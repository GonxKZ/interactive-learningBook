import { describe, expect, it } from 'vitest';
import {
  abiertoDe,
  avanzar,
  escribirLlamada,
  esperaDe,
  extremosAbiertos,
  iniciar,
  llamadaPendiente,
  matar,
  puedenAvanzar,
} from './maquina.ts';
import type { Configuracion, Efecto, Estado, Proceso } from './maquina.ts';

const base: Configuracion = { orden: 'ls', archivos: [], olvidaCerrar: false, capacidad: 4 };

/** Deja correr siempre al primero que pueda, que es lo que hace la simulación sola. */
function hastaElFinal(configuracion: Partial<Configuracion>, preferido?: number): Estado {
  let estado = iniciar({ ...base, ...configuracion });
  for (let paso = 0; paso < 200; paso += 1) {
    const pids = puedenAvanzar(estado);
    const pid = pids.find((candidato) => candidato === preferido) ?? pids[0];
    if (pid === undefined) return estado;
    estado = avanzar(estado, pid).estado;
  }
  return estado;
}

const contenido = (estado: Estado, nombre: string): readonly string[] | undefined =>
  estado.archivos.find((archivo) => archivo.nombre === nombre)?.lineas;

const dosNotas = [
  { nombre: 'notas.txt', lineas: ['pan'] },
  { nombre: 'carta.txt', lineas: ['hola'] },
];

describe('una orden sola', () => {
  it('nace de un fork, cambia de programa, termina y la recoge el intérprete', () => {
    let estado = iniciar({ ...base, orden: 'echo hola' });
    expect(estado.procesos.map(({ pid }) => pid)).toEqual([100]);

    estado = avanzar(estado, 100).estado;
    expect(estado.procesos.map(({ pid, nombre }) => [pid, nombre])).toEqual([
      [100, 'bash'],
      [101, 'bash'],
    ]);
    expect(puedenAvanzar(estado)).toEqual([101]);

    estado = avanzar(estado, 101).estado;
    expect(estado.procesos[1]?.nombre).toBe('echo');
    estado = avanzar(estado, 101).estado;
    expect(estado.terminal).toEqual(['hola']);
    estado = avanzar(estado, 101).estado;
    expect(estado.procesos[1]?.fin).toEqual({ clase: 'codigo', codigo: 0 });
    expect(puedenAvanzar(estado)).toEqual([100]);

    estado = avanzar(estado, 100).estado;
    expect(estado.procesos.map(({ pid }) => pid)).toEqual([100]);
    expect(estado.recogidos).toEqual([{ pid: 101, nombre: 'echo', fin: { clase: 'codigo', codigo: 0 } }]);
    expect(puedenAvanzar(estado)).toEqual([]);
  });

  it('sigue siendo bash si el programa no existe, y acaba con 127', () => {
    const estado = hastaElFinal({ orden: 'sl' });
    expect(estado.terminal).toEqual(['bash: sl: orden no encontrada']);
    expect(estado.recogidos).toEqual([{ pid: 101, nombre: 'bash', fin: { clase: 'codigo', codigo: 127 } }]);
  });

  it('no arranca nada si la línea no se entiende', () => {
    const estado = iniciar({ ...base, orden: 'ls |' });
    expect(estado.error).toBe('Falta una orden a un lado de `|`.');
    expect(puedenAvanzar(estado)).toEqual([]);
  });
});

describe('las redirecciones', () => {
  it('crean el archivo antes de que ls mire la carpeta', () => {
    const estado = hastaElFinal({ orden: 'ls > lista.txt', archivos: dosNotas });
    expect(contenido(estado, 'lista.txt')).toEqual(['carta.txt', 'lista.txt', 'notas.txt']);
    expect(estado.terminal).toEqual([]);
  });

  it('vacían el archivo si ya existía', () => {
    const estado = hastaElFinal({ orden: 'echo nuevo > notas.txt', archivos: dosNotas });
    expect(contenido(estado, 'notas.txt')).toEqual(['nuevo']);
  });

  it('avisan y no ejecutan nada si el archivo de entrada no existe', () => {
    const estado = hastaElFinal({ orden: 'sort < nada.txt' });
    expect(estado.terminal).toEqual(['bash: nada.txt: No existe el archivo']);
    expect(estado.recogidos.map(({ fin }) => fin)).toEqual([{ clase: 'codigo', codigo: 1 }]);
  });
});

describe('las tuberías', () => {
  it('numeran los descriptores como lo hace bash de verdad', () => {
    let estado = iniciar({ ...base, orden: 'ls | wc -l' });
    estado = avanzar(estado, 100).estado;
    expect(estado.procesos[0]?.descriptores.map(({ numero }) => numero)).toEqual([0, 1, 2, 3, 4]);
    const vistas: string[] = [];
    for (const pid of [100, 100, 100, 100, 101, 101, 101, 101, 102, 102, 102]) {
      const { suceso, estado: despues } = avanzar(estado, pid);
      estado = despues;
      if (suceso.tipo === 'llamada') vistas.push(`${suceso.pid}: ${suceso.llamada}`);
    }
    expect(vistas).toEqual([
      '100: fork()',
      '100: close(4)',
      '100: fork()',
      '100: close(3)',
      '101: close(3)',
      '101: dup2(4, 1)',
      '101: close(4)',
      '101: execvp("ls")',
      '102: dup2(3, 0)',
      '102: close(3)',
      '102: execvp("wc -l")',
    ]);
  });

  it('llevan la salida de una orden a la entrada de la siguiente', () => {
    expect(hastaElFinal({ orden: 'ls | wc -l', archivos: dosNotas }).terminal).toEqual(['2']);
    const frutas = [{ nombre: 'frutas.txt', lineas: ['pera', 'uva', 'pera'] }];
    expect(hastaElFinal({ orden: 'sort < frutas.txt | uniq', archivos: frutas }).terminal).toEqual([
      'pera',
      'uva',
    ]);
    expect(hastaElFinal({ orden: 'cat frutas.txt | grep er | head -1', archivos: frutas }).terminal).toEqual([
      'pera',
    ]);
  });

  it('hacen esperar a quien escribe cuando no cabe más y a quien lee cuando no hay nada', () => {
    const lineas = ['1', '2', '3', '4', '5', '6'];
    const estado = hastaElFinal({
      orden: 'cat seis.txt | wc -l',
      archivos: [{ nombre: 'seis.txt', lineas }],
      capacidad: 4,
    });
    expect(estado.terminal).toEqual(['6']);
  });

  it('dan a wc un 0 o un 1 según quién llegue antes a la carpeta', () => {
    const orden = 'ls | wc -l > cuenta.txt';
    expect(contenido(hastaElFinal({ orden }), 'cuenta.txt')).toEqual(['0']);
    expect(contenido(hastaElFinal({ orden }, 102), 'cuenta.txt')).toEqual(['1']);
  });

  it('nunca llegan a su final si bash se queda con el extremo de escritura', () => {
    const estado = hastaElFinal({ orden: 'ls | wc -l', olvidaCerrar: true });
    expect(estado.procesos.map(({ nombre }) => nombre)).toEqual(['bash', 'wc']);
    expect(estado.terminal).toEqual([]);
  });

  it('matan con SIGPIPE a quien escribe cuando ya no lee nadie', () => {
    const estado = hastaElFinal({ orden: 'yes | head -2' });
    expect(estado.terminal).toEqual(['y', 'y']);
    expect(estado.recogidos).toEqual(
      expect.arrayContaining([
        { pid: 101, nombre: 'yes', fin: { clase: 'senal', senal: 'SIGPIPE' } },
        { pid: 102, nombre: 'head', fin: { clase: 'codigo', codigo: 0 } },
      ]),
    );
  });
});

describe('lo que no procede', () => {
  it('no cambia nada y dice por qué', () => {
    const estado = avanzar(iniciar(base), 100).estado;
    expect(avanzar(estado, 100)).toEqual({
      estado,
      suceso: { tipo: 'bloqueado', pid: 100, nombre: 'bash', espera: { clase: 'hijos' } },
    });
    expect(avanzar(estado, 7)).toEqual({ estado, suceso: { tipo: 'no-existe', pid: 7 } });
    expect(matar(estado, 100)).toEqual({ estado, suceso: { tipo: 'es-el-interprete' } });
    expect(matar(estado, 7)).toEqual({ estado, suceso: { tipo: 'no-existe', pid: 7 } });
  });

  it('un proceso muerto no avanza ni se puede matar otra vez', () => {
    const vivo = avanzar(iniciar(base), 100).estado;
    const { estado } = matar(vivo, 101);
    expect(estado.procesos[1]?.fin).toEqual({ clase: 'senal', senal: 'SIGKILL' });
    expect(estado.procesos[1]?.descriptores).toEqual([]);
    expect(avanzar(estado, 101)).toEqual({
      estado,
      suceso: { tipo: 'ya-ha-terminado', pid: 101, nombre: 'bash' },
    });
    expect(matar(estado, 101).suceso.tipo).toBe('ya-ha-terminado');
  });
});

/** Lo que pide y lo que consigue cada proceso de la lista, por orden. */
function seguir(
  configuracion: Partial<Configuracion>,
  pids: readonly number[],
): { readonly estado: Estado; readonly llamadas: readonly string[]; readonly efectos: readonly Efecto[] } {
  let estado = iniciar({ ...base, ...configuracion });
  const llamadas: string[] = [];
  const efectos: Efecto[] = [];
  for (const pid of pids) {
    const { estado: despues, suceso } = avanzar(estado, pid);
    if (suceso.tipo !== 'llamada') throw new Error(`El ${pid} no puede avanzar: ${suceso.tipo}`);
    llamadas.push(suceso.llamada);
    efectos.push(suceso.efecto);
    estado = despues;
  }
  return { estado, llamadas, efectos };
}

const procesoCon = (estado: Estado, pid: number): Proceso => {
  const proceso = estado.procesos.find((candidato) => candidato.pid === pid);
  if (proceso === undefined) throw new Error(`No hay ningún proceso ${pid}`);
  return proceso;
};

describe('la capacidad de una tubería', () => {
  it.each([
    [4, 4],
    [1, 1],
    [2.7, 2],
    [0, 1],
    [-3, 1],
    [Number.NaN, 1],
  ])('con %d caben %i', (pedida, cabe) => {
    expect(iniciar({ ...base, capacidad: pedida }).capacidad).toBe(cabe);
  });

  it('deja pasar lo que quepa y guarda lo demás', () => {
    const { estado, efectos } = seguir(
      { orden: 'yes | head -9', capacidad: 3 },
      [100, 100, 100, 100, 100, 101, 101, 101, 101, 101, 101],
    );
    expect(efectos.slice(-2)).toEqual([
      { tipo: 'write', cuantas: 2, quedan: 0, en: 'la tubería' },
      { tipo: 'write', cuantas: 1, quedan: 1, en: 'la tubería' },
    ]);
    expect(estado.tuberias).toEqual([{ id: 'tuberia-1', lineas: ['y', 'y', 'y'] }]);
    expect(esperaDe(estado, procesoCon(estado, 101))).toEqual({ clase: 'hueco', tuberia: 'tuberia-1' });
  });
});

describe('los números de los descriptores', () => {
  it('se aprovechan los que se han cerrado', () => {
    const { llamadas, efectos } = seguir(
      { orden: 'cat < notas.txt > copia.txt | wc -l', archivos: dosNotas },
      [100, 100, 101, 101, 101, 101, 101, 101, 101, 101, 101, 101],
    );
    expect(llamadas.slice(2)).toEqual([
      'close(3)',
      'dup2(4, 1)',
      'close(4)',
      'open("notas.txt")',
      'dup2(3, 0)',
      'close(3)',
      'open("copia.txt")',
      'dup2(3, 1)',
      'close(3)',
      'execvp("cat")',
    ]);
    expect(efectos[5]).toEqual({ tipo: 'open', fd: 3, archivo: 'notas.txt', como: 'leer' });
    expect(efectos[8]).toEqual({ tipo: 'open', fd: 3, archivo: 'copia.txt', como: 'crear' });
  });

  it('se guardan por orden, aunque se cambie uno de en medio', () => {
    const { estado } = seguir({ orden: 'ls | wc -l' }, [100, 100, 101, 101]);
    expect(procesoCon(estado, 101).descriptores).toEqual([
      { numero: 0, abierto: 'terminal' },
      { numero: 1, abierto: 'tuberia-1/escritura' },
      { numero: 2, abierto: 'terminal' },
      { numero: 4, abierto: 'tuberia-1/escritura' },
    ]);
  });

  it('dicen cuándo se cierra el último de cada extremo', () => {
    const { efectos } = seguir(
      { orden: 'true | true' },
      [100, 100, 100, 100, 100, 101, 101, 101, 102, 102, 102, 102],
    );
    // El hijo 101 conserva su salida, que es una copia del 4. El 102 cierra el 3 y se queda con el 0.
    expect(efectos.filter(({ tipo }) => tipo === 'close')).toEqual([
      { tipo: 'close', fd: 4, ultimo: null },
      { tipo: 'close', fd: 3, ultimo: null },
      { tipo: 'close', fd: 3, ultimo: null },
      { tipo: 'close', fd: 4, ultimo: null },
      { tipo: 'close', fd: 3, ultimo: null },
    ]);
  });

  it.each(['lectura', 'escritura'] as const)('avisan si era el último extremo de %s', (clase) => {
    const estado = seguir({ orden: 'ls | wc -l' }, [100]).estado;
    const bash = procesoCon(estado, 100);
    const fd = clase === 'lectura' ? 3 : 4;
    const { suceso, estado: despues } = avanzar(
      { ...estado, procesos: [{ ...bash, pendientes: [{ tipo: 'close', fd }] }] },
      100,
    );
    expect(suceso).toMatchObject({ efecto: { tipo: 'close', fd, ultimo: clase } });
    expect(despues.abiertos.map(({ id }) => id)).toEqual([
      'terminal',
      clase === 'lectura' ? 'tuberia-1/escritura' : 'tuberia-1/lectura',
    ]);
    expect(despues.tuberias).toHaveLength(1);
  });
});

describe('dos tuberías a la vez', () => {
  const { estado } = seguir(
    { orden: 'yes | cat | wc -l' },
    [100, 100, 100, 100, 100, 100, 100, 100, 101, 101, 101, 101, 101],
  );

  it('tienen nombres distintos y extremos distintos', () => {
    expect(estado.tuberias).toEqual([
      { id: 'tuberia-1', lineas: ['y', 'y'] },
      { id: 'tuberia-2', lineas: [] },
    ]);
    // De la primera ya solo escribe `yes`. De la segunda, el hijo que va a ser `cat`.
    expect(extremosAbiertos(estado, 'tuberia-1', 'escritura')).toBe(1);
    expect(extremosAbiertos(estado, 'tuberia-2', 'escritura')).toBe(1);
    expect(extremosAbiertos(estado, 'tuberia-1', 'lectura')).toBe(1);
    // Este lo tienen los dos últimos hijos y bash, que todavía no ha cerrado el suyo.
    expect(extremosAbiertos(estado, 'tuberia-2', 'lectura')).toBe(3);
    expect(extremosAbiertos(estado, 'tuberia-3', 'lectura')).toBe(0);
  });

  it('no mezclan lo que llevan', () => {
    let actual = estado;
    while (procesoCon(actual, 102).programa === null) actual = avanzar(actual, 102).estado;
    while (procesoCon(actual, 103).programa === null) actual = avanzar(actual, 103).estado;
    expect(esperaDe(actual, procesoCon(actual, 103))).toEqual({ clase: 'datos', tuberia: 'tuberia-2' });
    expect(esperaDe(actual, procesoCon(actual, 102))).toBeNull();

    // `yes` escribe otra vez en la primera mientras `cat` pasa a la segunda lo que ya había leído.
    actual = avanzar(actual, 102).estado;
    actual = avanzar(actual, 101).estado;
    actual = avanzar(actual, 102).estado;
    expect(actual.tuberias).toEqual([
      { id: 'tuberia-1', lineas: ['y', 'y'] },
      { id: 'tuberia-2', lineas: ['y', 'y'] },
    ]);
    actual = avanzar(actual, 103).estado;
    expect(actual.tuberias.map(({ lineas }) => lineas.length)).toEqual([2, 0]);
  });
});

describe('los archivos de la carpeta', () => {
  it('no se tocan los que no son', () => {
    const { estado, efectos } = seguir(
      { orden: 'echo nuevo > notas.txt', archivos: dosNotas },
      [100, 101, 101, 101, 101, 101],
    );
    expect(efectos[1]).toEqual({ tipo: 'open', fd: 3, archivo: 'notas.txt', como: 'vaciar' });
    expect(efectos.at(-1)).toEqual({ tipo: 'write', cuantas: 1, quedan: 0, en: '`notas.txt`' });
    expect(estado.archivos).toEqual([
      { nombre: 'notas.txt', lineas: ['nuevo'] },
      { nombre: 'carta.txt', lineas: ['hola'] },
    ]);
  });

  it('se lee el que se ha pedido, y una sola vez', () => {
    const { estado, efectos } = seguir(
      { orden: 'cat < carta.txt', archivos: dosNotas },
      [100, 101, 101, 101, 101, 101, 101, 101],
    );
    expect(efectos.slice(-3)).toEqual([
      { tipo: 'read', cuantas: 1 },
      { tipo: 'write', cuantas: 1, quedan: 0, en: 'la terminal' },
      { tipo: 'read-fin', de: 'archivo' },
    ]);
    expect(estado.terminal).toEqual(['hola']);
  });

  it('cada `open` da un archivo abierto distinto, con su propia posición', () => {
    const { estado } = seguir(
      { orden: 'cat < carta.txt > copia.txt', archivos: dosNotas },
      [100, 101, 101, 101, 101, 101, 101, 101, 101],
    );
    expect(estado.abiertos).toEqual([
      { id: 'terminal', clase: 'terminal' },
      { id: 'abierto-1', clase: 'archivo', nombre: 'carta.txt', posicion: 1 },
      { id: 'abierto-2', clase: 'archivo', nombre: 'copia.txt', posicion: 0 },
    ]);
  });

  it('dos procesos que abren el mismo por separado se escriben encima', () => {
    const estado = hastaElFinal({ orden: 'echo uno > f.txt | echo dos > f.txt' }, 101);
    expect(contenido(estado, 'f.txt')).toEqual(['dos']);
    // Si los dos lo abren antes de que nadie escriba, el segundo empieza también en la línea 0.
    const { estado: juntos } = seguir(
      { orden: 'cat a.txt > f.txt | echo tres > f.txt', archivos: [{ nombre: 'a.txt', lineas: ['1', '2'] }] },
      [
        100, 100, 100, 100, 100, 101, 101, 101, 101, 101, 101, 101, 102, 102, 102, 102, 102, 102, 101, 101,
        101, 102,
      ],
    );
    expect(contenido(juntos, 'f.txt')).toEqual(['tres', '2']);
    expect(contenido(juntos, 'a.txt')).toEqual(['1', '2']);
  });

  it('avisa quien intenta abrir uno que no existe, que puede ser bash o el programa', () => {
    expect(hastaElFinal({ orden: 'sort nada.txt' }).terminal).toEqual([
      'sort: nada.txt: No existe el archivo',
    ]);
    const { efectos } = seguir({ orden: 'sort nada.txt' }, [100, 101, 101]);
    expect(efectos.at(-1)).toEqual({ tipo: 'open-falla', archivo: 'nada.txt' });
  });
});

describe('lo que está abierto', () => {
  it('lo de la terminal acaba en la terminal', () => {
    const { estado } = seguir({ orden: 'cat' }, [100, 101]);
    expect(abiertoDe(estado, procesoCon(estado, 101), 0)).toEqual({ id: 'terminal', clase: 'terminal' });
    expect(abiertoDe(estado, procesoCon(estado, 101), 7)).toBeUndefined();
    expect(seguir({ orden: 'cat' }, [100, 101, 101]).efectos.at(-1)).toEqual({
      tipo: 'read-fin',
      de: 'terminal',
    });
  });

  it('se olvida cuando ya no lleva a ello ningún descriptor', () => {
    const estado = hastaElFinal({ orden: 'cat < notas.txt | wc -l', archivos: dosNotas });
    expect(estado.abiertos).toEqual([{ id: 'terminal', clase: 'terminal' }]);
    expect(estado.tuberias).toEqual([]);
  });

  it('a un proceso terminado no le queda nada por pedir', () => {
    const { estado } = matar(seguir({ orden: 'ls' }, [100]).estado, 101);
    expect(llamadaPendiente(procesoCon(estado, 101))).toBeNull();
    expect(esperaDe(estado, procesoCon(estado, 101))).toBeNull();
  });
});

describe('cómo se escribe cada llamada', () => {
  it.each([
    [{ tipo: 'pipe' }, 'pipe(t)'],
    [{ tipo: 'fork', hijo: [] }, 'fork()'],
    [{ tipo: 'close', fd: 3 }, 'close(3)'],
    [{ tipo: 'dup2', de: 4, a: 1 }, 'dup2(4, 1)'],
    [{ tipo: 'open', archivo: 'a.txt', para: 'leer' }, 'open("a.txt")'],
    [{ tipo: 'execvp', palabras: ['wc', '-l'] }, 'execvp("wc -l")'],
    [{ tipo: 'wait' }, 'wait()'],
    [{ tipo: 'readdir' }, 'readdir()'],
    [{ tipo: 'read', fd: 0 }, 'read(0)'],
    [{ tipo: 'write', fd: 1, lineas: ['a'] }, 'write(1)'],
    [{ tipo: 'exit', codigo: 2 }, 'exit(2)'],
  ] as const)('%o', (llamada, escrita) => {
    expect(escribirLlamada(llamada)).toBe(escrita);
  });
});
