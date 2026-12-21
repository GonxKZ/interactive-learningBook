import { describe, expect, it } from 'vitest';
import { avanzar, iniciar, matar, puedenAvanzar } from './maquina.ts';
import type { Configuracion, Estado } from './maquina.ts';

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
