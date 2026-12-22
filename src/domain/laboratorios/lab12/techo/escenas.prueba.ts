/** Las escenas del tejado en la GPU de juguete: por dónde pasan, lo que contestan y lo que explican. */
import { describe, expect, it } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { motor } from './_pruebas/historia.ts';
import { JUGUETE } from './_pruebas/juguete.ts';
import { ESCENAS } from './escenas.ts';
import type { EstadoDeTecho } from './motor.ts';
import { PROGRAMA } from './programa.ts';
import type { Programa } from './programa.ts';
import { hastaDonde } from './punto.ts';
import type { Punto } from './punto.ts';

it('cada escena empieza donde dice y cambia lo que dice', () => {
  expect(Object.fromEntries(ESCENAS.map(({ id, configuracion }) => [id, configuracion]))).toEqual({
    'cuanto-da-de-si': {
      programa: {
        nombre: 'copia',
        cuentas: 1,
        operacion: 'fma',
        precision: 'float',
        sitio: 'memoria',
        tesela: 128,
        orden: 'cuadro',
      },
      guion: [
        { mando: 'nombre', a: 'escalar' },
        { mando: 'nombre', a: 'matriz-vector' },
        { mando: 'nombre', a: 'matriz-matriz' },
      ],
    },
    'bajo-la-vertiente': {
      programa: {
        nombre: 'cuentas',
        cuentas: 1,
        operacion: 'fma',
        precision: 'float',
        sitio: 'memoria',
        tesela: 16,
        orden: 'disperso',
      },
      guion: [
        { mando: 'cuentas', a: 2 },
        { mando: 'cuentas', a: 4 },
        { mando: 'cuentas', a: 8 },
        { mando: 'cuentas', a: 16 },
        { mando: 'cuentas', a: 32 },
        { mando: 'cuentas', a: 64 },
        { mando: 'cuentas', a: 128 },
        { mando: 'cuentas', a: 256 },
      ],
    },
    'bajo-lo-llano': {
      programa: {
        nombre: 'cuentas',
        cuentas: 256,
        operacion: 'fma',
        precision: 'float',
        sitio: 'memoria',
        tesela: 16,
        orden: 'disperso',
      },
      guion: [
        { mando: 'sitio', a: 'l2' },
        { mando: 'sitio', a: 'l1' },
        { mando: 'operacion', a: 'suma' },
        { mando: 'operacion', a: 'fma' },
        { mando: 'precision', a: 'double' },
      ],
    },
    'subir-por-los-bytes': {
      programa: {
        nombre: 'matriz-matriz',
        cuentas: 1,
        operacion: 'fma',
        precision: 'float',
        sitio: 'memoria',
        tesela: 16,
        orden: 'disperso',
      },
      guion: [
        { mando: 'tesela', a: 32 },
        { mando: 'tesela', a: 64 },
        { mando: 'tesela', a: 128 },
      ],
    },
    'debajo-hay-otro-techo': {
      programa: {
        nombre: 'matriz-matriz',
        cuentas: 1,
        operacion: 'fma',
        precision: 'float',
        sitio: 'memoria',
        tesela: 32,
        orden: 'disperso',
      },
      guion: [
        { mando: 'orden', a: 'filas' },
        { mando: 'orden', a: 'cuadro' },
        { mando: 'tesela', a: 64 },
      ],
    },
    libre: {
      programa: {
        nombre: 'cuentas',
        cuentas: 8,
        operacion: 'fma',
        precision: 'float',
        sitio: 'memoria',
        tesela: 16,
        orden: 'disperso',
      },
      guion: [],
    },
  });
});

const EXPLICACIONES: Readonly<Record<string, string>> = {
  'cuanto-da-de-si':
    'Hace 12,5 GFLOP/s de los 8,00 TFLOP/s que podrían hacer las unidades. Necesita 8 bytes para cada dos operaciones, y la memoria le da 50,0 GB/s: ya va al 50 % de su techo. En la misma GPU, multiplicar dos matrices hace 4,00 TFLOP/s, porque usa cada dato muchas veces.',
  'bajo-la-vertiente':
    'Tarda lo mismo. Con una FMA por número hace 25,0 GFLOP/s y con dos, 50,0 GFLOP/s: el doble de trabajo en el mismo tiempo. Lo que tarda es traer los números, y las unidades estaban paradas esperándolos. El regalo se acaba al pasar la esquina del tejado: de 128 a 256 FMA solo va 2,0 veces más deprisa, porque ahora lo que no da más son las unidades.',
  'bajo-lo-llano':
    'Va 1,00 veces más deprisa. Con 256 FMA por número, la memoria solo trabaja el 50 % del tiempo, y darle más caudal no sirve de nada. Lo que mueve el punto es la instrucción: solo con sumas hace 3,20 TFLOP/s, y con números `double`, 80,0 GFLOP/s.',
  'subir-por-los-bytes':
    'Va 9,0 veces más deprisa, de 200 GFLOP/s a 1,80 TFLOP/s. Una tesela con el doble de lado tiene cuatro veces más resultados y necesita el doble de datos, así que cada byte sirve para el doble de operaciones. Al doblar tres veces el lado, el techo sube ocho veces por los bytes, y llega a 9 porque algunas de las de 128 comparten sus datos en la L2. Además, las de 16 se quedan al 50 % del suyo, y las de 128 van al 50 %.',
  'debajo-hay-otro-techo':
    'Contra el de la L1, y va al 50 % de él. Al aprovechar cada dato unas 10 veces en la L2, la memoria dejó de estorbar y el programa pasó de 400 GFLOP/s a 1,00 TFLOP/s. Ahora lo frena leer los datos de la memoria compartida: cada hilo lee cuatro números para hacer cuatro FMA. Con teselas de 64 lee ocho para hacer dieciséis, y sube a 2,00 TFLOP/s.',
};

it.each(ESCENAS.filter((escena) => 'prediccion' in escena))('$id explica lo que ha pasado', (escena) => {
  const respuesta = responderEscena(motor, escena);
  expect(respuesta !== null && 'explicacion' in respuesta ? respuesta.explicacion : null).toBe(
    EXPLICACIONES[escena.id],
  );
});

/** Un punto que va a tantas operaciones por nanosegundo. */
function aEstas(gflops: number, cambios: Partial<Programa>): Punto {
  const punto = hastaDonde({ ...PROGRAMA, ...cambios }, JUGUETE);
  return { ...punto, ritmo: gflops / punto.gasto.flop };
}

/** La opción que sale si esos son los puntos que se han visto. */
function opcion(id: (typeof ESCENAS)[number]['id'], ...rastro: readonly Punto[]): number {
  const escena = ESCENAS.find((una) => una.id === id);
  if (escena === undefined || !('prediccion' in escena)) return Number.NaN;
  const estado: EstadoDeTecho = { programa: PROGRAMA, guion: [], rastro, corrido: true };
  const final: Final<EstadoDeTecho> = { estado, terminada: true };
  return escena.prediccion.segun === 'esta-historia' ? escena.prediccion.correcta([final]) : Number.NaN;
}

describe('la respuesta sale de los puntos', () => {
  it('qué parte de lo que pueden hace el producto escalar', () => {
    // Las unidades de juguete hacen 8000 operaciones por nanosegundo.
    expect(
      [7000, 6000, 100, 80, 40].map((gflops) =>
        opcion('cuanto-da-de-si', aEstas(gflops, { nombre: 'escalar' })),
      ),
    ).toEqual([0, 1, 1, 2, 2]);
  });

  it('cuánto más tarda con el doble de operaciones', () => {
    // Si hace las mismas por segundo, con el doble tarda el doble.
    expect(
      [100, 112, 116, 150, 160, 200].map((con) =>
        opcion('bajo-la-vertiente', aEstas(100, { cuentas: 1 }), aEstas(con, { cuentas: 2 })),
      ),
    ).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('cuánto se gana al acercar los datos', () => {
    const cuentas = 256;
    expect(
      [1100, 1000, 200, 150, 100].map((cerca) =>
        opcion(
          'bajo-lo-llano',
          aEstas(100, { cuentas, sitio: 'memoria' }),
          aEstas(cerca, { cuentas, sitio: 'l1' }),
          aEstas(9999, { cuentas, sitio: 'l1', operacion: 'suma' }),
          aEstas(9999, { cuentas, sitio: 'l1', precision: 'double' }),
        ),
      ),
    ).toEqual([0, 1, 1, 2, 2]);
  });

  it('cuánto se gana con teselas más grandes', () => {
    const nombre = 'matriz-matriz';
    expect(
      [140, 150, 390, 400, 900].map((grande) =>
        opcion(
          'subir-por-los-bytes',
          aEstas(100, { nombre, tesela: 16 }),
          aEstas(grande, { nombre, tesela: 128 }),
        ),
      ),
    ).toEqual([0, 1, 1, 2, 2]);
  });

  it('contra qué techo choca, si es que ha corrido', () => {
    const cuadro = { nombre: 'matriz-matriz', orden: 'cuadro' } as const;
    expect(opcion('debajo-hay-otro-techo', aEstas(1, { ...cuadro, tesela: 32 }))).toBe(2);
    expect(() => opcion('debajo-hay-otro-techo', aEstas(1, { ...cuadro, tesela: 64 }))).toThrow(
      'Ese programa no ha corrido en esta historia',
    );
  });
});
