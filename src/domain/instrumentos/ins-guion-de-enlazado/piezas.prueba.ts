import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { DEL_CAPITULO } from './guiones.ts';
import { motor } from './motor.ts';
import { bytes, enHexadecimal } from './rotulos.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };

function recorrer(configuracion: Configuracion) {
  const inicial = motor.iniciar(configuracion);
  const estados: Estado[] = [inicial];
  const tocadas: (readonly string[])[] = [];
  for (let actual = inicial; motor.siguiente(actual) !== null;) {
    const paso = motor.reducir(actual, AVANZAR);
    actual = paso.estado;
    estados.push(actual);
    tocadas.push(paso.sucesos[0]?.piezas ?? []);
  }
  return { estados, tocadas, inicial, final: estados.at(-1) ?? inicial };
}

const { estados, tocadas, inicial, final } = recorrer({ programa: 'caja', guion: DEL_CAPITULO });
const veces = <T>(cuantas: number, que: T): readonly T[] => Array.from({ length: cuantas }, () => que);
const medida = (nombre: string, valor: string) => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'con este guion',
});

describe('cómo va cambiando cada pieza', () => {
  const sinCorriente = veces(6, undefined);

  it.each<[string, readonly (string | undefined)[]]>([
    ['guion', ['sin enlazar', ...veces(4, 'enlazando'), ...veces(6, 'enlaza')]],
    [
      'procesador',
      [
        ...veces(6, 'apagado'),
        'recién encendido',
        ...veces(3, 'ejecuta `arrancar`'),
        'dando vueltas en `main`',
      ],
    ],
    [
      'flash',
      [
        'vacía',
        'ocupados 8 bytes de 131072',
        'ocupados 226 bytes de 131072',
        ...veces(8, 'ocupados 258 bytes de 131072'),
      ],
    ],
    ['sram', [...veces(3, 'vacía'), 'ocupados 32 bytes de 8192', ...veces(7, 'ocupados 40 bytes de 8192')]],
    ['caja', [...sinCorriente, ...veces(2, 'ruido'), ...veces(2, '0, 3, 7, 9'), '8, 7, 1, 1']],
    ['pasos', [...sinCorriente, ...veces(3, 'ruido'), '0', '10']],
    ['huella', [...sinCorriente, ...veces(3, 'ruido'), '0', '0x3bd5f']],
  ])('%s', (id, esperados) => {
    expect(estados.map((estado) => motor.examinar(estado, id)?.valor)).toEqual(esperados);
  });

  it('cada paso dice qué piezas ha tocado, y ninguna más', () => {
    const particulas = [0, 1, 2, 3].map((i) => `caja/${i}`);
    const objetos = ['caja-o', 'main-o', 'arranque-o'].map((archivo) => `objeto/${archivo}`);
    const descartadas = ['caja-o', 'main-o', 'arranque-o'].map((archivo) => `trozo/${archivo}/arm-exidx`);
    const alEnlazar = (tocadas[4] ?? []).filter((id) => !id.startsWith('nombre/'));
    expect(alEnlazar.toSorted()).toEqual([...objetos, 'guion', ...descartadas].toSorted());
    expect(tocadas[4]?.length).toBeGreaterThan(alEnlazar.length + 5);
    const enOrden = (piezas: readonly string[]) => piezas.toSorted();
    expect(
      tocadas
        .filter((_, paso) => paso !== 4)
        .slice(0, -1)
        .map(enOrden),
    ).toEqual(
      [
        ['guion', 'flash', 'flash/vectores', 'objeto/arranque-o', 'trozo/arranque-o/vectores'],
        [
          'flash',
          'flash/text',
          ...objetos,
          'trozo/caja-o/text',
          'trozo/main-o/text',
          'trozo/arranque-o/text',
        ],
        ['flash', 'flash/data', 'sram', 'sram/data', 'objeto/caja-o', 'trozo/caja-o/data'],
        ['sram', 'sram/bss', 'objeto/main-o', 'trozo/main-o/bss'],
        [
          // En el chip no hay archivos, y lo que solo tenía tamaño ya es una variable.
          ...objetos,
          ...descartadas,
          'trozo/main-o/bss',
          'sram/data',
          'sram/bss',
          'caja',
          ...particulas,
          'pasos',
          'huella',
          'procesador',
        ],
        ['flash/vectores', 'procesador'],
        ['caja', ...particulas],
        ['pasos', 'huella'],
      ].map(enOrden),
    );
  });
});

describe('las piezas, por dentro', () => {
  it('el guion y sus nombres, por orden de dirección', () => {
    const guion = motor.examinar(final, 'guion');
    expect(guion).toMatchObject({
      padre: null,
      nombre: 'Guion de enlazado',
      ingles: 'linker script',
      categoria: 'implementacion',
      termino: 'guion-de-enlazado',
      cita: { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' },
      cifras: [medida('Ocupa', `${DEL_CAPITULO.split('\n').length} líneas`)],
    });
    const valores = guion?.partes.map((id) => motor.examinar(final, id)?.valor ?? '') ?? [];
    expect(valores.length).toBeGreaterThan(5);
    expect(valores).toEqual(valores.toSorted());
    expect(motor.examinar(final, 'nombre/datos-en-flash')).toEqual({
      id: 'nombre/datos-en-flash',
      padre: 'guion',
      nombre: 'Nombre `datos_en_flash`',
      valor: '0x080000E4',
      explicacion: 'Un nombre y una dirección. No ocupa memoria en el chip.',
      partes: [],
      relaciones: [{ tipo: 'apunta', hacia: 'flash/data', explicacion: 'Es una dirección de esta sección.' }],
    });
    const corto = motor.iniciar({ programa: 'caja', guion: '' });
    expect(motor.examinar(corto, 'guion')?.cifras).toEqual([medida('Ocupa', '1 línea')]);
  });

  it('un nombre señala la sección en la que lo crea el guion, aunque valga donde empieza la siguiente', () => {
    const senala = (id: string) =>
      motor.examinar(final, `nombre/${id}`)?.relaciones.map(({ hacia }) => hacia);
    expect(motor.examinar(final, 'nombre/datos-fin')?.valor).toBe('0x20000020');
    expect(motor.examinar(final, 'nombre/ceros-inicio')?.valor).toBe('0x20000020');
    expect(['datos-inicio', 'datos-fin', 'ceros-inicio', 'ceros-fin'].map(senala)).toEqual([
      ['sram/data'],
      ['sram/data'],
      ['sram/bss'],
      ['sram/bss'],
    ]);
    // El tope es el primer byte que ya no es de la SRAM.
    expect(senala('tope-de-la-pila')).toEqual(['sram']);
    expect(senala('main')).toEqual(['flash/text']);
    const lejos = DEL_CAPITULO.replace('ORIGIN(SRAM) + LENGTH(SRAM)', '0x40000000');
    const { final: sinPila } = recorrer({ programa: 'caja', guion: lejos });
    expect(motor.examinar(sinPila, 'nombre/tope-de-la-pila')?.relaciones).toEqual([]);
  });

  it('dos nombres que se quedan iguales no comparten pieza', () => {
    const { enlace } = final;
    if (enlace === null) throw new Error('no ha enlazado');
    const simbolos = [
      { nombre: '__', valor: 1 },
      { nombre: 'x_1', valor: 3 },
      { nombre: 'x.1', valor: 2 },
      { nombre: '_X1_', valor: 4 },
      { nombre: 'b', valor: 5 },
      { nombre: 'a', valor: 5 },
    ];
    const conOtros: Estado = { ...final, enlace: { ...enlace, simbolos } };
    const ids = motor.examinar(conOtros, 'guion')?.partes ?? [];
    expect(ids).toEqual([
      'nombre/sin-letras',
      'nombre/x-1',
      'nombre/x-1-2',
      'nombre/x1',
      'nombre/a',
      'nombre/b',
    ]);
    expect(ids.map((id) => motor.examinar(conOtros, id)?.nombre)).toEqual([
      'Nombre `__`',
      'Nombre `x.1`',
      'Nombre `x_1`',
      'Nombre `_X1_`',
      'Nombre `a`',
      'Nombre `b`',
    ]);
  });

  it('las dos memorias', () => {
    const cita = { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' };
    const cifra = (nombre: string, valor: string) => ({ nombre, valor, categoria: 'implementacion' });
    expect(motor.examinar(inicial, 'flash')).toEqual({
      id: 'flash',
      padre: null,
      nombre: 'Flash',
      categoria: 'implementacion',
      termino: 'memoria-flash',
      valor: 'vacía',
      explicacion: 'Lo que se graba en el chip. Sigue ahí al apagarlo.',
      cifras: [cifra('Empieza en', '0x08000000'), cifra('Mide', '128 KiB')],
      cita,
      partes: [],
      relaciones: [],
    });
    expect(motor.examinar(inicial, 'sram')).toEqual({
      id: 'sram',
      padre: null,
      nombre: 'SRAM',
      categoria: 'implementacion',
      valor: 'vacía',
      explicacion: 'Las variables y la pila. Al encender el chip trae ruido.',
      cifras: [cifra('Empieza en', '0x20000000'), cifra('Mide', '8 KiB')],
      cita,
      partes: [],
      relaciones: [],
    });
  });

  it('la copia que viaja y la sección que vive', () => {
    expect(motor.examinar(final, 'flash/data')).toMatchObject({
      padre: 'flash',
      nombre: 'Sección `.data`',
      categoria: 'observacion',
      termino: 'seccion',
      explicacion: 'Las variables que empiezan con un valor distinto de cero.',
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'sram/data',
          explicacion: 'Estos bytes viajan aquí, y el arranque los tiene que llevar a la SRAM.',
        },
      ],
    });
    expect(motor.examinar(final, 'flash/data')?.cifras?.slice(0, 2)).toEqual([
      medida('VMA', '0x20000000'),
      medida('LMA', '0x080000E4'),
    ]);
    expect(motor.examinar(final, 'sram/data')).toMatchObject({ padre: 'sram', relaciones: [] });
    expect(motor.examinar(final, 'flash/text')?.relaciones).toEqual([]);
    expect(motor.examinar(final, 'flash/vectores')?.relaciones).toEqual([
      {
        tipo: 'alimenta',
        hacia: 'procesador',
        explicacion: 'De aquí ha leído dónde empieza la pila y a qué función saltar.',
      },
    ]);
    expect(motor.examinar(estados[6] ?? inicial, 'flash/vectores')?.relaciones).toEqual([]);
    expect(motor.examinar(final, 'flash/text')?.cifras?.at(-1)).toEqual(
      medida('Viene de', 'caja.o, main.o, arranque.o'),
    );
  });

  it('cada sección conocida dice qué lleva, y las demás, que el nombre es del lector', () => {
    const explicaciones = ['flash/vectores', 'flash/text', 'flash/data', 'sram/bss'].map(
      (id) => motor.examinar(final, id)?.explicacion ?? '',
    );
    const { final: conTabla } = recorrer({ programa: 'con-paredes', guion: DEL_CAPITULO });
    explicaciones.push(motor.examinar(conTabla, 'flash/rodata')?.explicacion ?? '');
    const guion = DEL_CAPITULO.replace('  .data : {', '  .mis_cosas : {').replace(
      'LOADADDR(.data)',
      'LOADADDR(.mis_cosas)',
    );
    const { final: conOtroNombre } = recorrer({ programa: 'caja', guion });
    explicaciones.push(motor.examinar(conOtroNombre, 'sram/mis-cosas')?.explicacion ?? '');
    expect(new Set(explicaciones).size).toBe(6);
    expect(Math.min(...explicaciones.map(({ length }) => length))).toBeGreaterThan(20);
    expect(explicaciones.at(-1)).toMatch(/^Una sección con un nombre que has elegido tú\./u);
  });

  it('las variables', () => {
    expect(motor.examinar(final, 'sram/data')?.partes).toEqual(['caja']);
    expect(motor.examinar(final, 'sram/bss')?.partes).toEqual(['pasos', 'huella']);
    expect(motor.examinar(final, 'sram')?.partes).toEqual(['sram/data', 'sram/bss']);
    expect(motor.examinar(final, 'caja')).toMatchObject({
      padre: 'sram/data',
      nombre: 'La variable `caja`',
      cifras: [medida('Está en', '0x20000000')],
      partes: ['caja/0', 'caja/1', 'caja/2', 'caja/3'],
    });
    const dondeEsta = ['pasos', 'huella'].map((id) => motor.examinar(final, id)?.cifras?.[0]?.valor);
    expect(dondeEsta.toSorted()).toEqual(['0x20000020', '0x20000024']);
    const alCopiar = estados[8] ?? inicial;
    expect(motor.examinar(alCopiar, 'caja/1')).toEqual({
      id: 'caja/1',
      padre: 'caja',
      nombre: 'Partícula 1',
      valor: 'casilla 3, sentido -1',
      explicacion: 'Dos números de cuatro bytes: la casilla, de la 0 a la 9, y el sentido, que es 1 o −1.',
      partes: [],
      relaciones: [],
    });
  });

  it('lo que el guion manda a donde no hay memoria', () => {
    const guion = DEL_CAPITULO.replace('ORIGIN = 0x20000000', 'ORIGIN = 0x30000000');
    const { final: perdido } = recorrer({ programa: 'caja', guion });
    expect(motor.examinar(perdido, 'fuera')).toMatchObject({
      padre: null,
      nombre: 'Donde el chip no tiene memoria',
      valor: '8 bytes',
      relaciones: [],
    });
    expect(motor.examinar(perdido, 'fuera/bss')).toMatchObject({
      padre: 'fuera',
      valor: '8 bytes en 0x30000020',
    });
    expect(motor.examinar(perdido, 'flash/data')?.relaciones).toEqual([]);
    expect(motor.examinar(perdido, 'procesador')?.valor).toBe('parado en un fallo');
  });

  it('el procesador enseña lo que ha leído', () => {
    expect(motor.examinar(inicial, 'procesador')).toMatchObject({
      padre: null,
      nombre: 'Procesador',
      cifras: [],
    });
    expect(motor.examinar(final, 'procesador')).toMatchObject({
      cifras: [medida('Puntero de pila', '0x20002000'), medida('Salta a', '0x0800008D')],
      cita: { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.1.3, p. 2-4' },
      partes: [],
      relaciones: [],
    });
  });

  it('si no enlaza, no hay nada que encender', () => {
    const { final: roto } = recorrer({ programa: 'recorrido', guion: DEL_CAPITULO });
    expect(motor.examinar(roto, 'guion')?.valor).toBe('no enlaza');
    expect(motor.examinar(roto, 'procesador')?.valor).toBe('apagado');
    expect(motor.examinar(roto, 'caja')).toBeNull();
  });
});

describe('cómo se escriben los números', () => {
  it('las direcciones, con ocho cifras', () => {
    expect([0, 0x080000e4, 0xffffffff].map(enHexadecimal)).toEqual([
      '0x00000000',
      '0x080000E4',
      '0xFFFFFFFF',
    ]);
  });
  it('un byte va en singular', () => {
    expect([0, 1, 2].map(bytes)).toEqual(['0 bytes', '1 byte', '2 bytes']);
  });
});
