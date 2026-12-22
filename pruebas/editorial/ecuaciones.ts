/**
 * Las fórmulas de la muestra: dos con su fuente de verdad y tres que solo sirven para estirar el dibujo. Las tres
 * dicen que son de prueba y no afirman nada.
 */
import type { Libro } from '#aplicacion/libro/libro.ts';
import amdahl from '#contenido/ecuaciones/ec-amdahl.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { Ecuacion, Simbolo } from '#dominio/explicaciones/ecuacion.ts';
import { libroDePrueba } from './libro.ts';
import { OBRAS } from './obras.ts';

/** La misma cuenta que trae el capítulo de la caché, con tres símbolos y dos multiplicaciones. */
const acceso: Ecuacion = {
  id: 'ec-prueba-tiempo-medio',
  titulo: 'Lo que tarda, de media, en llegar un dato',
  tex: 't = a \\cdot t_a + (1 - a) \\cdot t_f',
  seLee:
    'El tiempo medio es la parte de aciertos por lo que tarda un acierto, más la parte de fallos por lo que tarda un fallo.',
  simbolos: [
    {
      id: 'a',
      tex: 'a',
      nombre: 'aciertos',
      seLee: 'a',
      queEs: 'Qué parte de las veces el dato ya estaba en la caché. El resto son fallos.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.01,
      inicial: 0.95,
      escala: 'lineal',
    },
    {
      id: 'ta',
      tex: 't_a',
      nombre: 'lo que tarda un acierto',
      seLee: 'te sub a',
      queEs: 'Los ciclos que pasan hasta tener el dato cuando está en la caché.',
      unidad: 'ciclos',
      minimo: 1,
      maximo: 50,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'tf',
      tex: 't_f',
      nombre: 'lo que tarda un fallo',
      seLee: 'te sub efe',
      queEs: 'Los ciclos que pasan cuando no está y hay que ir a buscarlo a la memoria.',
      unidad: 'ciclos',
      minimo: 10,
      maximo: 1000,
      paso: 10,
      inicial: 200,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo medio',
    seLee: 'te',
    unidad: 'ciclos',
    queEs: 'Lo que cuesta un acceso cuando se reparten entre todos los aciertos y los fallos.',
  },
  calcular: ({ a = 0, ta = 0, tf = 0 }) => a * ta + (1 - a) * tf,
  ejemplo: {
    valores: { a: 0.95, ta: 4, tf: 200 },
    desarrollo: ['0,95 · 4 = 3,8', '(1 − 0,95) · 200 = 10', '3,8 + 10 = 13,8 ciclos'],
  },
  limites:
    'Cuenta los accesos de uno en uno. Un procesador que pide varios datos a la vez, o que sigue con otra cosa mientras espera, pierde menos tiempo del que sale aquí.',
  cita: { recurso: 'mutlu-eth-2022-lec23-caches', lugar: 'diapositiva 72' },
};

const simbolo = (id: string, tex: string, nombre: string, resto: Partial<Simbolo> = {}): Simbolo => ({
  id,
  tex,
  nombre,
  seLee: nombre,
  queEs: 'Un símbolo de prueba, con una frase de las que ocupan más de una línea en un teléfono.',
  unidad: null,
  minimo: 1,
  maximo: 10,
  paso: 1,
  inicial: 2,
  escala: 'lineal',
  ...resto,
});
const dePrueba = {
  seLee: 'Una fórmula de prueba, que se lee de izquierda a derecha.',
  resultado: { tex: 'P', nombre: 'resultado', seLee: 'pe', unidad: 'W', queEs: 'Lo que sale de la prueba.' },
  limites: 'Es una prueba: no dice nada del mundo.',
  cita: { recurso: 'hill-marty-2008-amdahl-multicore', lugar: 'lugar de prueba' },
} as const;

const muchos: Ecuacion = {
  ...dePrueba,
  id: 'ec-prueba-muchos-simbolos',
  titulo: 'Seis símbolos seguidos y un `fork`',
  tex: 'P = \\alpha \\cdot N \\cdot C \\cdot V^2 \\cdot f',
  simbolos: [
    simbolo('alfa', '\\alpha', 'actividad', {
      minimo: 0.0001,
      maximo: 1,
      paso: 0.0001,
      inicial: 0.001,
      escala: 'logaritmica',
    }),
    simbolo('N', 'N', 'veces que sale `fork`', { maximo: 100, inicial: 28, escala: 'logaritmica' }),
    simbolo('C', 'C', 'capacidad de un hilo', { unidad: 'fF' }),
    simbolo('V', 'V', 'tensión', { minimo: 0.5, maximo: 3.3, paso: 0.05, inicial: 1, unidad: 'V' }),
    simbolo('f', 'f', 'frecuencia', { unidad: 'GHz' }),
  ],
  calcular: ({ alfa = 0, N = 0, C = 0, V = 0, f = 0 }) => alfa * N * C * V * V * f * 1000,
  ejemplo: { valores: { alfa: 0.001, N: 28, C: 2, V: 1, f: 2 }, desarrollo: ['0,001 · 28 = 0,028', '112 W'] },
};

const signo: Ecuacion = {
  ...dePrueba,
  id: 'ec-prueba-signo-y-exponente',
  titulo: 'Un signo, una fracción y un exponente',
  tex: 'v = (-1)^{s} \\times \\left(1 + \\frac{f}{2^{23}}\\right) \\times 2^{\\,E - 127}',
  simbolos: [
    simbolo('s', 's', 'signo', { minimo: 0, maximo: 1, inicial: 0 }),
    simbolo('e', 'E', 'exponente guardado', { maximo: 254, inicial: 129 }),
    simbolo('f', 'f', 'fracción', { minimo: 0, maximo: 7864320, paso: 524288, inicial: 5242880 }),
  ],
  resultado: { ...dePrueba.resultado, tex: 'v', nombre: 'valor', unidad: null },
  calcular: ({ s = 0, e = 0, f = 0 }) => (s === 1 ? -1 : 1) * (1 + f / 8388608) * 2 ** (e - 127),
  ejemplo: { valores: { s: 0, e: 129, f: 5242880 }, desarrollo: ['1,625 · 4 = 6,5'] },
};

const pegados: Ecuacion = {
  ...dePrueba,
  id: 'ec-prueba-parte-entera',
  titulo: 'Un símbolo pegado a un número y otro en el numerador',
  tex: 'i = \\left\\lfloor \\frac{v}{2^{12 + 9n}} \\right\\rfloor \\bmod 512',
  simbolos: [
    simbolo('v', 'v', 'dirección virtual', { minimo: 0, maximo: 2 ** 47, paso: 4096, inicial: 2 ** 32 }),
    simbolo('n', 'n', 'nivel de la tabla', { minimo: 0, maximo: 3, inicial: 2 }),
  ],
  resultado: { ...dePrueba.resultado, tex: 'i', nombre: 'índice', unidad: null },
  calcular: ({ v = 0, n = 0 }) => Math.floor(v / 2 ** (12 + 9 * n)) % 512,
  ejemplo: { valores: { v: 2 ** 32, n: 2 }, desarrollo: ['4'] },
};

export const ecuacionesDePrueba: readonly Ecuacion[] = [amdahl, acceso, muchos, signo, pegados];

/** Las dos obras que citan, con los datos del catálogo maestro. */
const [plantilla] = OBRAS;
if (plantilla === undefined) throw new Error('No hay obras de prueba.');
const citadas: readonly Recurso[] = [
  {
    ...plantilla,
    id: 'hill-marty-2008-amdahl-multicore',
    titulo: "Amdahl's Law in the Multicore Era (IEEE Computer 2008)",
    autores: ['Mark D. Hill', 'Michael R. Marty'],
    anio: 2008,
    anioOriginal: 2008,
    url: 'https://research.cs.wisc.edu/multifacet/papers/ieeecomputer08_amdahl_multicore.pdf',
  },
  {
    ...plantilla,
    id: 'mutlu-eth-2022-lec23-caches',
    titulo: 'ETH Zürich DDCA Lecture 23: Memory Hierarchy and Caches',
    autores: ['Onur Mutlu'],
    anio: 2022,
    anioOriginal: 2022,
    url: 'https://safari.ethz.ch/digitaltechnik/spring2022/lib/exe/fetch.php?media=onur-digitaldesign_comparch-2022-lecture23-memory-hierarchy-and-caches-afterlecture.pdf',
  },
];

export const libroDeFormulas: Libro = {
  biblioteca: {
    ...libroDePrueba.biblioteca,
    recursos: new Map([
      ...libroDePrueba.biblioteca.recursos,
      ...citadas.map((una) => [una.id, una] as const),
    ]),
  },
  contenido: {
    ...libroDePrueba.contenido,
    ecuaciones: new Map(ecuacionesDePrueba.map((una) => [una.id, una])),
  },
};
