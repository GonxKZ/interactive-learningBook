import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { escribir } from './memoria.ts';
import { motor } from './motor.ts';

const HABITUAL: Configuracion = { caja: 0x20000000, quietas: 0x20000800, pila: 0x20002000, guardia: null };
const GUARDIA = { numero: 0, base: 0x20000820, tamano: 32, permiso: 'nada', ejecutable: false } as const;
const AVANZAR: Accion = { tipo: 'avanzar' };

const cifra = (nombre: string, valor: string) => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'en este programa',
});
const veces = <T>(cuantas: number, que: T): readonly T[] => Array.from({ length: cuantas }, () => que);
const desdeHasta = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

/** Todos los estados de la historia, y las piezas que dice tocar cada paso. */
function recorrer(configuracion: Configuracion) {
  const estados: Estado[] = [motor.iniciar(configuracion)];
  const tocadas: (readonly string[])[] = [];
  for (let actual = estados[0]; actual !== undefined && motor.siguiente(actual) !== null;) {
    const paso = motor.reducir(actual, AVANZAR);
    actual = paso.estado;
    estados.push(actual);
    tocadas.push(paso.sucesos[0]?.piezas ?? []);
  }
  return { estados, tocadas };
}

const { estados, tocadas } = recorrer(HABITUAL);
const inicial = motor.iniciar(HABITUAL);
const final = estados.at(-1) ?? inicial;
const valores = (id: string): readonly (string | undefined)[] =>
  estados.map((estado) => motor.examinar(estado, id)?.valor);

describe('cómo va cambiando cada pieza', () => {
  it.each<[string, readonly string[]]>([
    [
      'programa',
      [
        'a punto de llenar la caja',
        'a punto de llamar a `dibujar`',
        ...veces(3, 'poniendo la pantalla a cero'),
        ...veces(4, 'pintando las partículas'),
        'a punto de contar las quietas',
        'acabado',
      ],
    ],
    ['caja', ['ruido', ...veces(2, '256 partículas'), ...veces(8, '256 partículas, 1 cambiada sin querer')]],
    ['particulas-248', ['ruido', ...veces(2, 'como las puso main'), ...veces(8, 'la 255 ha cambiado')]],
    ['quietas', [...veces(4, 'ruido'), ...veces(6, '0'), '1']],
    ['pila', [...veces(2, 'vacía'), ...veces(9, 'llega hasta 0x200007F8')]],
    ['registros', [...veces(2, 'sin guardar'), ...veces(9, 'guardados')]],
    [
      'puntos',
      [
        ...veces(3, '0 de 6144 bytes a cero'),
        '8 de 6144 bytes a cero',
        '12 de 6144 bytes a cero',
        ...veces(6, 'a cero antes de pintar'),
      ],
    ],
    [
      'fila-0',
      [
        ...veces(3, 'sin borrar'),
        'a cero los 8 primeros bytes',
        'a cero los 12 primeros bytes',
        'a cero',
        'un punto en la columna 0',
        ...veces(3, 'puntos en las columnas 0, 32 y 64'),
        // `quietas` está en ese byte, y `main` guarda en ella un 1.
        'puntos en las columnas 0, 8, 32 y 64',
      ],
    ],
    [
      'fila-63',
      [
        ...veces(5, 'sin borrar'),
        ...veces(2, 'a cero'),
        ...veces(2, 'puntos en las columnas 31, 63 y 95'),
        // El de la partícula 255, que ya no está en la casilla en la que la puso `main`.
        ...veces(2, 'puntos en las columnas 1, 31, 63 y 95'),
      ],
    ],
  ])('%s', (id, esperados) => {
    expect(valores(id)).toEqual(esperados);
  });

  it('cada paso dice qué piezas ha tocado, y ninguna más', () => {
    const filas = (desde: number): readonly string[] =>
      desdeHasta(desde, 63).map((numero) => `fila-${numero}`);
    const grupos = desdeHasta(0, 31).map((numero) => `particulas-${8 * numero}`);
    expect(tocadas).toEqual([
      ['programa', 'caja', ...grupos],
      ['programa', 'pila', 'registros'],
      ['caja', 'puntos', 'particulas-248', 'fila-0'],
      ['quietas', 'puntos', 'fila-0'],
      ['programa', 'puntos', ...filas(0)],
      ['particulas-248', 'fila-0'],
      filas(0),
      [],
      ['programa', 'fila-63'],
      ['programa', 'quietas', 'fila-0'],
    ]);
  });
});

describe('las piezas, por dentro', () => {
  it('el programa', () => {
    const relaciones = [
      {
        tipo: 'necesita',
        hacia: 'pila',
        categoria: 'implementacion',
        explicacion: '`dibujar` guarda allí dos registros y los 6144 puntos.',
      },
    ];
    expect(motor.examinar(inicial, 'programa')).toMatchObject({
      padre: null,
      nombre: 'El programa',
      explicacion: '`main` llena la caja, llama a `dibujar` y después cuenta las partículas con sentido 0.',
      relaciones,
    });
    expect(motor.examinar(final, 'programa')?.explicacion).toBe(
      'Ha contado 1 con sentido 0. Al llenar la caja no había ninguna.',
    );
    const parado = recorrer({ ...HABITUAL, guardia: GUARDIA }).estados.at(-1) ?? inicial;
    expect(motor.examinar(parado, 'programa')?.valor).toBe('parado al tocar 0x20000820');
  });

  it('la SRAM', () => {
    expect(motor.examinar(final, 'sram')).toEqual({
      id: 'sram',
      padre: null,
      nombre: 'SRAM',
      valor: '8192 bytes',
      explicacion: 'Toda la memoria para variables de este chip. La pila sale del mismo sitio.',
      cifras: [cifra('Empieza en', '0x20000000'), cifra('Acaba en', '0x20001FFF')],
      partes: ['caja', 'quietas', 'pila'],
      relaciones: [],
    });
  });

  it('la caja dice cuánto comparte con la pantalla, caiga donde caiga', () => {
    const enComun = (cambios: Partial<Configuracion>): string | undefined =>
      motor.examinar(motor.iniciar({ ...HABITUAL, ...cambios }), 'caja')?.relaciones[0]?.explicacion;
    const son = (bytes: number): string => `Tienen ${bytes} bytes en común. Quien escriba el último, gana.`;
    expect(enComun({})).toBe(son(8));
    expect(enComun({ caja: 0x20000400 })).toBe(son(1032));
    expect(enComun({ caja: 0x20001700 })).toBe(son(2048));
    expect(enComun({ caja: 0x20001000, pila: 0x20001408 })).toBe(son(1024));
    expect(motor.examinar(final, 'caja')).toMatchObject({
      padre: 'sram',
      nombre: 'La caja',
      cifras: [cifra('Empieza en', '0x20000000'), cifra('Mide', '2048 bytes')],
      relaciones: [{ tipo: 'compite', hacia: 'puntos', categoria: 'observacion' }],
    });
  });

  it('un grupo de partículas', () => {
    expect(motor.examinar(final, 'particulas-248')).toEqual({
      id: 'particulas-248',
      padre: 'caja',
      nombre: 'Partículas 248 a 255',
      valor: 'la 255 ha cambiado',
      explicacion:
        '`main` puso la 255 en la casilla 63 y con sentido -1. Lo que hay ahora lo ha escrito `dibujar` pensando que eran puntos.',
      cifras: [
        cifra('Empieza en', '0x200007C0'),
        cifra('Partícula 248', 'casilla 56, sentido 1'),
        cifra('Partícula 249', 'casilla 57, sentido -1'),
        cifra('Partícula 250', 'casilla 58, sentido 1'),
        cifra('Partícula 251', 'casilla 59, sentido -1'),
        cifra('Partícula 252', 'casilla 60, sentido 1'),
        cifra('Partícula 253', 'casilla 61, sentido -1'),
        cifra('Partícula 254', 'casilla 62, sentido 1'),
        cifra('Partícula 255', 'casilla 1, sentido 0'),
      ],
      partes: [],
      relaciones: [],
    });
    const antes = motor.examinar(inicial, 'particulas-0');
    expect(antes?.explicacion).toBe('Ocho partículas seguidas, 64 bytes.');
    expect(antes?.cifras?.slice(1)).toEqual(desdeHasta(0, 7).map((i) => cifra(`Partícula ${i}`, 'ruido')));
  });

  it('un grupo a medio llenar', () => {
    const { estados: cortados } = recorrer({
      ...HABITUAL,
      caja: 0x20000010,
      guardia: { ...GUARDIA, base: 0x20000020 },
    });
    expect(motor.examinar(cortados.at(-1) ?? inicial, 'particulas-0')?.valor).toBe('2 de 8 llenas');
  });

  it('la pila, los registros, `quietas` y la pantalla dicen dónde empiezan', () => {
    const empieza = (id: string) => {
      const pieza = motor.examinar(final, id);
      return [pieza?.padre, pieza?.nombre, pieza?.termino, pieza?.cifras?.[0]];
    };
    expect(['pila', 'registros', 'quietas', 'puntos', 'fila-1'].map(empieza)).toEqual([
      ['sram', 'La pila', 'pila', cifra('Empieza en', '0x20002000')],
      ['pila', 'R7 y LR', 'direccion-de-vuelta', cifra('Empieza en', '0x20001FF8')],
      ['sram', 'La variable quietas', undefined, cifra('Empieza en', '0x20000800')],
      ['pila', 'La pantalla', undefined, cifra('Empieza en', '0x200007F8')],
      ['puntos', 'Fila 1', undefined, cifra('Empieza en', '0x20000858')],
    ]);
    expect(motor.examinar(final, 'puntos')?.cifras?.[1]).toEqual(cifra('Mide', '6144 bytes'));
    expect(motor.examinar(final, 'pila')?.partes).toEqual(['registros', 'puntos']);
    const explicaciones = ['pila', 'registros', 'quietas', 'puntos', 'caja'].map(
      (id) => motor.examinar(final, id)?.explicacion.length ?? 0,
    );
    expect(Math.min(...explicaciones)).toBeGreaterThan(20);
  });

  it('los registros se estropean si les cae un punto encima', () => {
    const pisados = { ...final, sram: escribir(final.sram, 0x20001ffc, '01') };
    expect(motor.examinar(pisados, 'registros')?.valor).toBe('estropeados');
  });

  it('las filas que quedan por debajo de la SRAM lo dicen', () => {
    const bajo = motor.iniciar({ ...HABITUAL, caja: 0x200017f8, quietas: 0x20001ff8, pila: 0x200017f8 });
    expect(motor.examinar(bajo, 'fila-0')?.explicacion).toBe(
      'Una fila de la pantalla, 96 bytes. Empieza por debajo de la SRAM, donde no hay memoria.',
    );
    expect(motor.examinar(bajo, 'fila-1')?.explicacion).toBe('Una fila de la pantalla, 96 bytes seguidos.');
  });
});

describe('la MPU', () => {
  const relaciones = [
    {
      tipo: 'controla',
      hacia: 'programa',
      categoria: 'implementacion',
      explicacion: 'Si un acceso no está permitido, lo para y provoca un fallo.',
    },
  ];

  it('apagada', () => {
    expect(motor.examinar(inicial, 'mpu')).toEqual({
      id: 'mpu',
      padre: null,
      nombre: 'La MPU',
      ingles: 'memory protection unit',
      termino: 'mpu',
      valor: 'apagada',
      explicacion: 'Sin ella, el procesador deja escribir en toda la SRAM.',
      partes: [],
      relaciones,
    });
  });

  it('encendida, con su región', () => {
    const encendida = motor.iniciar({ ...HABITUAL, guardia: GUARDIA });
    expect(motor.examinar(encendida, 'mpu')).toMatchObject({
      valor: 'encendida, con una región',
      explicacion:
        'Mira cada acceso antes de que salga. Donde no hay región se aplica el mapa de fondo, que lo permite todo en la SRAM.',
      partes: ['region-0'],
      relaciones,
    });
    expect(motor.examinar(encendida, 'region-0')).toEqual({
      id: 'region-0',
      padre: 'mpu',
      nombre: 'Región 0',
      valor: 'de 0x20000820 a 0x2000083F, sin permisos',
      explicacion: 'Un hueco que nadie puede tocar. No guarda nada y solo sirve para que salte el fallo.',
      cifras: [cifra('Mide', '32 bytes')],
      partes: [],
      relaciones: [],
    });
    const conLectura = motor.iniciar({ ...HABITUAL, guardia: { ...GUARDIA, permiso: 'todos-leen' } });
    expect(motor.examinar(conLectura, 'region-0')?.valor).toBe('de 0x20000820 a 0x2000083F, con permisos');
  });

  it('al ponerla cambian ella, su región y todo lo que vuelve a empezar', () => {
    const { sucesos } = motor.reducir(inicial, { tipo: 'poner-region', base: 0x20000820, tamano: 32 });
    expect(sucesos[0]?.piezas).toEqual(['mpu', 'region-0']);
  });

  it('al mover la pila cambian la pila, los registros, la pantalla y sus filas', () => {
    const { sucesos } = motor.reducir(inicial, { tipo: 'colocar', que: 'pila', en: 0x20001ff8 });
    expect(sucesos[0]?.piezas).toEqual([
      'pila',
      'registros',
      'puntos',
      ...desdeHasta(0, 63).map((numero) => `fila-${numero}`),
    ]);
  });
});
