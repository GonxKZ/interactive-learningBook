import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { avanzar, iniciar, matar } from './maquina.ts';
import type { Configuracion, Estado } from './maquina.ts';
import { contar, decirFin, examinar, piezasDePrimerNivel, todasLasPiezas } from './piezas.ts';

const base: Configuracion = {
  orden: 'yes | head -2',
  archivos: [
    { nombre: 'carta.txt', lineas: ['hola', 'adiós'] },
    { nombre: 'nada.txt', lineas: [] },
  ],
  olvidaCerrar: false,
  capacidad: 4,
};

const tras = (configuracion: Partial<Configuracion>, ...pids: readonly number[]): Estado =>
  pids.reduce((estado, pid) => avanzar(estado, pid).estado, iniciar({ ...base, ...configuracion }));

const mirar = (estado: Estado, id: string): PiezaViva => {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No existe «${id}»`);
  return pieza;
};

/** `bash` ya ha hecho todo lo suyo, y los dos hijos están a punto de empezar. */
const LISTOS = [100, 100, 100, 100, 100] as const;
/** `yes` ha colocado sus descriptores y es ya `yes`. */
const YES = [101, 101, 101, 101] as const;
const HEAD = [102, 102, 102] as const;

describe('un proceso', () => {
  it('dice si puede seguir y qué hará', () => {
    const alEmpezar = tras({});
    expect(mirar(alEmpezar, 'proceso-100')).toEqual({
      id: 'proceso-100',
      padre: null,
      nombre: 'Proceso 100',
      termino: 'proceso',
      valor: 'bash, listo',
      explicacion: 'El intérprete de órdenes. Lo siguiente que hará es `pipe(t)`.',
      partes: ['proceso-100/descriptor-0', 'proceso-100/descriptor-1', 'proceso-100/descriptor-2'],
      relaciones: [],
    });
    expect(mirar(tras({}, ...LISTOS), 'proceso-101')).toMatchObject({
      valor: 'bash, listo',
      explicacion: 'Hijo del 100. Lo siguiente que hará es `close(3)`.',
      relaciones: [],
    });
  });

  it('dice a quién espera el intérprete', () => {
    expect(mirar(tras({}, ...LISTOS), 'proceso-100')).toMatchObject({
      valor: 'bash, bloqueado',
      explicacion:
        'El intérprete de órdenes. Está parado en `wait()` porque no ha terminado ninguno de sus hijos.',
      relaciones: [
        {
          tipo: 'espera',
          hacia: 'proceso-101',
          explicacion:
            '`wait` no vuelve hasta que termine uno de los hijos, y el 101 (bash) sigue en marcha.',
        },
        {
          tipo: 'espera',
          hacia: 'proceso-102',
          explicacion:
            '`wait` no vuelve hasta que termine uno de los hijos, y el 102 (bash) sigue en marcha.',
        },
      ],
    });
  });

  it('dice que espera datos si la tubería está vacía', () => {
    expect(mirar(tras({}, ...LISTOS, ...HEAD), 'proceso-102')).toMatchObject({
      valor: 'head, bloqueado',
      explicacion:
        'Hijo del 100. Está parado en `read(0)` porque la tubería está vacía y todavía hay quien puede escribir en ella.',
      relaciones: [
        {
          tipo: 'espera',
          hacia: 'tuberia-1',
          explicacion: 'Seguirá cuando lleguen datos o cuando se cierre el último extremo de escritura.',
        },
      ],
    });
  });

  it('dice que espera sitio si la tubería está llena', () => {
    expect(mirar(tras({}, ...LISTOS, ...YES, 101, 101), 'proceso-101')).toMatchObject({
      valor: 'yes, bloqueado',
      explicacion: 'Hijo del 100. Está parado en `write(1)` porque en la tubería no cabe nada más.',
      relaciones: [
        { tipo: 'espera', hacia: 'tuberia-1', explicacion: 'Seguirá cuando alguien lea y deje sitio.' },
      ],
    });
  });

  it('queda de zombi cuando termina, y no espera a nadie', () => {
    const muerto = matar(tras({}, ...LISTOS, ...HEAD), 102).estado;
    expect(mirar(muerto, 'proceso-102')).toMatchObject({
      valor: 'head, zombi',
      explicacion: 'Terminó por la señal `SIGKILL`. El núcleo guarda ese dato hasta que bash llame a `wait`.',
      partes: [],
      relaciones: [],
    });
  });

  it('dice si bash no ha entendido la línea o si ya ha acabado con ella', () => {
    expect(mirar(tras({ orden: 'ls |' }), 'proceso-100')).toMatchObject({
      valor: 'bash, en el indicador',
      explicacion: 'No ha entendido la línea. Falta una orden a un lado de `|`.',
    });
    expect(mirar(tras({ orden: 'true' }, 100, 101, 101, 100), 'proceso-100')).toMatchObject({
      valor: 'bash, en el indicador',
      explicacion: 'Ha recogido a todos sus hijos y espera la siguiente línea.',
    });
  });
});

describe('un descriptor', () => {
  const estado = tras({}, ...LISTOS);

  it('dice para qué sirve por acuerdo y adónde lleva', () => {
    expect(mirar(estado, 'proceso-101/descriptor-0')).toEqual({
      id: 'proceso-101/descriptor-0',
      padre: 'proceso-101',
      nombre: 'Descriptor 0 del 101',
      termino: 'descriptor-de-archivo',
      valor: 'lleva a la terminal',
      explicacion: 'Por acuerdo entre los programas, el 0 es la entrada.',
      partes: [],
      relaciones: [
        {
          tipo: 'apunta',
          hacia: 'terminal',
          explicacion: 'Lo que el proceso lea o escriba con este número va a parar ahí.',
        },
      ],
    });
    expect(mirar(estado, 'proceso-101/descriptor-1').explicacion).toBe(
      'Por acuerdo entre los programas, el 1 es la salida.',
    );
    expect(mirar(estado, 'proceso-101/descriptor-2').explicacion).toBe(
      'Por acuerdo entre los programas, el 2 es los errores.',
    );
  });

  it('puede llevar a cualquiera de los dos extremos de una tubería o a un archivo', () => {
    expect(mirar(estado, 'proceso-101/descriptor-3')).toMatchObject({
      valor: 'lee de la tubería 1',
      explicacion:
        'Un número que solo vale dentro de este proceso. Era el más pequeño libre cuando se abrió.',
      relaciones: [{ hacia: 'tuberia-1/lectura' }],
    });
    expect(mirar(estado, 'proceso-101/descriptor-4').valor).toBe('escribe en la tubería 1');
    expect(mirar(tras({ orden: 'cat < carta.txt' }, 100, 101), 'proceso-101/descriptor-3').valor).toBe(
      'lleva a `carta.txt`',
    );
  });
});

describe('una tubería', () => {
  it('dice cuánto tiene dentro y qué extremos quedan', () => {
    const vacia = tras({}, ...LISTOS);
    expect(mirar(vacia, 'tuberia-1')).toEqual({
      id: 'tuberia-1',
      padre: null,
      nombre: 'Tubería 1',
      valor: '0 líneas dentro',
      explicacion:
        'Un trozo de memoria del núcleo por el que pasan datos de un proceso a otro. Ahora está vacía.',
      partes: ['tuberia-1/lectura', 'tuberia-1/escritura'],
      relaciones: [],
    });
    const conDos = tras({}, ...LISTOS, ...YES, 101);
    expect(mirar(conDos, 'tuberia-1')).toMatchObject({
      valor: '2 líneas dentro',
      explicacion: 'Memoria del núcleo con lo que se ha escrito y nadie ha leído aún: `y y`.',
    });
    expect(mirar(matar(conDos, 101).estado, 'tuberia-1').partes).toEqual(['tuberia-1/lectura']);
  });

  it('distingue sus dos extremos y cuenta cuántos los tienen abiertos', () => {
    const estado = tras({}, 100, 100);
    expect(mirar(estado, 'tuberia-1/lectura')).toEqual({
      id: 'tuberia-1/lectura',
      padre: 'tuberia-1',
      nombre: 'Extremo de lectura de la 1',
      valor: '2 descriptores',
      explicacion: 'Cuando se cierre el último, a quien intente escribir lo matará `SIGPIPE`.',
      partes: [],
      relaciones: [],
    });
    expect(mirar(avanzar(estado, 100).estado, 'tuberia-1/escritura')).toMatchObject({
      nombre: 'Extremo de escritura de la 1',
      valor: '1 descriptor',
      explicacion: 'Mientras quede uno abierto, quien lee tiene que esperar, porque aún podría llegar algo.',
    });
  });

  it('no se confunde con la de al lado', () => {
    // `yes | cat | wc -l`, con la primera llena de datos y la segunda sin estrenar.
    const estado = tras({ orden: 'yes | cat | wc -l' }, 100, 100, 100, 100, 100, 100, 100, 100, ...YES, 101);
    expect(mirar(estado, 'tuberia-1').valor).toBe('2 líneas dentro');
    expect(mirar(estado, 'tuberia-2').valor).toBe('0 líneas dentro');
    expect(mirar(estado, 'tuberia-2').partes).toEqual(['tuberia-2/lectura', 'tuberia-2/escritura']);
    expect(mirar(estado, 'proceso-102/descriptor-3').valor).toBe('lee de la tubería 1');
  });

  it('se queda sin un extremo sin que cuente el de la otra', () => {
    const estado: Estado = {
      ...iniciar(base),
      tuberias: [
        { id: 'tuberia-1', lineas: [] },
        { id: 'tuberia-12', lineas: ['a'] },
      ],
      abiertos: [
        { id: 'tuberia-1/lectura', clase: 'lectura', tuberia: 'tuberia-1' },
        { id: 'tuberia-12/escritura', clase: 'escritura', tuberia: 'tuberia-12' },
      ],
    };
    expect(mirar(estado, 'tuberia-1').partes).toEqual(['tuberia-1/lectura']);
    expect(mirar(estado, 'tuberia-12')).toMatchObject({
      nombre: 'Tubería 12',
      valor: '1 línea dentro',
      partes: ['tuberia-12/escritura'],
    });
  });
});

describe('los archivos y la terminal', () => {
  it('un archivo abierto dice por dónde va y a qué archivo lleva', () => {
    const estado = tras({ orden: 'cat < nada.txt > copia.txt' }, 100, 101);
    expect(mirar(estado, 'abierto-1')).toEqual({
      id: 'abierto-1',
      padre: null,
      nombre: 'Archivo abierto 1',
      valor: 'línea 0',
      explicacion:
        'Por dónde se va leyendo o escribiendo. Lo comparten todos los descriptores que se han copiado de este.',
      partes: [],
      relaciones: [
        { tipo: 'apunta', hacia: 'archivo-2', explicacion: 'El archivo en el que se lee o se escribe.' },
      ],
    });
  });

  it('un archivo de la carpeta enseña lo que tiene', () => {
    const estado = tras({});
    expect(mirar(estado, 'archivo-1')).toEqual({
      id: 'archivo-1',
      padre: null,
      nombre: '`carta.txt`',
      valor: '2 líneas',
      explicacion: 'Un archivo de la carpeta, que contiene `hola adiós`.',
      partes: [],
      relaciones: [],
    });
    expect(mirar(estado, 'archivo-2')).toMatchObject({
      valor: '0 líneas',
      explicacion: 'Un archivo vacío de la carpeta en la que se ejecuta la orden.',
    });
  });

  it('la terminal enseña lo que han escrito en ella', () => {
    expect(mirar(tras({}), 'terminal')).toEqual({
      id: 'terminal',
      padre: null,
      nombre: 'La terminal',
      valor: '0 líneas en pantalla',
      explicacion: 'Todavía no ha escrito nadie en ella.',
      partes: [],
      relaciones: [],
    });
    expect(mirar(tras({ orden: 'cat carta.txt' }, 100, 101, 101, 101, 101), 'terminal')).toMatchObject({
      valor: '2 líneas en pantalla',
      explicacion: 'Lo que se ve en pantalla: `hola adiós`.',
    });
    expect(mirar(tras({ orden: 'echo a' }, 100, 101, 101), 'terminal').valor).toBe('1 línea en pantalla');
  });
});

describe('los identificadores', () => {
  it('se enumeran por clases, y cada pieza va seguida de sus partes', () => {
    const estado = tras({ orden: 'cat < carta.txt | wc -l' }, 100, 100, 101, 101, 101, 101);
    expect(piezasDePrimerNivel(estado)).toEqual([
      'proceso-100',
      'proceso-101',
      'tuberia-1',
      'abierto-1',
      'archivo-1',
      'archivo-2',
      'terminal',
    ]);
    const todas = todasLasPiezas(estado);
    expect(todas.slice(0, 7)).toEqual([
      'proceso-100',
      'proceso-100/descriptor-0',
      'proceso-100/descriptor-1',
      'proceso-100/descriptor-2',
      'proceso-100/descriptor-3',
      'proceso-100/descriptor-4',
      'proceso-101',
    ]);
    expect(todas.slice(-7)).toEqual([
      'tuberia-1',
      'tuberia-1/lectura',
      'tuberia-1/escritura',
      'abierto-1',
      'archivo-1',
      'archivo-2',
      'terminal',
    ]);
  });

  it('con dos cifras también valen', () => {
    const muchos = Array.from({ length: 12 }, (_, lugar) => ({ nombre: `f${lugar + 1}`, lineas: [] }));
    const estado: Estado = {
      ...iniciar({ ...base, archivos: muchos }),
      abiertos: [
        { id: 'terminal', clase: 'terminal' },
        { id: 'tuberia-12/lectura', clase: 'lectura', tuberia: 'tuberia-12' },
      ],
      tuberias: [{ id: 'tuberia-12', lineas: [] }],
    };
    const [bash] = estado.procesos;
    if (bash === undefined) throw new Error('Falta bash');
    const conDoce: Estado = {
      ...estado,
      procesos: [{ ...bash, descriptores: [{ numero: 12, abierto: 'tuberia-12/lectura' }] }],
    };
    expect(mirar(conDoce, 'archivo-12').nombre).toBe('`f12`');
    expect(mirar(conDoce, 'proceso-100/descriptor-12').valor).toBe('lee de la tubería 12');
    expect(mirar(conDoce, 'tuberia-12/lectura').nombre).toBe('Extremo de lectura de la 12');
  });

  it.each([
    'xproceso-100',
    'proceso-100/descriptor-0x',
    'proceso-1000',
    'proceso-100x',
    'proceso-100/descriptor-9',
    'xtuberia-1/lectura',
    'tuberia-1/lecturas',
    'tuberia-2',
    'xarchivo-1',
    'archivo-01',
    'archivo-0',
    'archivo-3',
    'archivo-1x',
    'abierto-1',
    'tuberia-1/otro',
  ])('«%s» no es ninguna pieza', (id) => {
    expect(examinar(tras({}, ...LISTOS), id)).toBeNull();
  });
});

it('los plurales y los finales se dicen bien', () => {
  expect([0, 1, 2].map((cuantos) => contar(cuantos, 'hilo', 'hilos'))).toEqual([
    '0 hilos',
    '1 hilo',
    '2 hilos',
  ]);
  expect(decirFin({ clase: 'codigo', codigo: 3 })).toBe('con el código 3');
  expect(decirFin({ clase: 'senal', senal: 'SIGPIPE' })).toBe('por la señal `SIGPIPE`');
});
