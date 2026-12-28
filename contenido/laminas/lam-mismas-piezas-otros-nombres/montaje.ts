/**
 * Un lanzamiento y un panel como los de las estaciones. Al fondo están todos los bloques. Uno se ha sacado delante, en
 * grande, con su memoria, su barrera y sus filas de treinta y dos. El panel dice cómo se llama en cada sitio la pieza
 * de la que se habla, y al pasar a otra cambian sus letras.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const LENGUAJES = ['CUDA, HIP', 'OpenCL', 'SYCL', 'WebGPU', 'Metal'] as const;
/** Cómo se llama cada pieza, en el mismo orden que los lenguajes. */
const NOMBRES = {
  todos: { rotulo: 'todos los hilos', en: ['grid', 'NDRange', 'nd_range', 'dispatch', 'grid'] },
  bloque: { rotulo: 'un bloque', en: ['block', 'work-group', 'work-group', 'workgroup', 'threadgroup'] },
  memoria: {
    rotulo: 'la memoria del bloque',
    en: ['__shared__', 'local', 'local_accessor', 'var<workgroup>', 'threadgroup'],
  },
  barrera: {
    rotulo: 'la barrera',
    en: ['__syncthreads()', 'barrier()', 'group_barrier()', 'workgroupBarrier()', 'threadgroup_barrier()'],
  },
  fila: { rotulo: 'los que van juntos', en: ['warp', 'sub-group', 'sub-group', 'subgroup', 'SIMD-group'] },
  hilo: { rotulo: 'un hilo', en: ['thread', 'work-item', 'work-item', 'invocation', 'thread'] },
} as const;
type Pieza = keyof typeof NOMBRES;

export interface Estado {
  /** De cuál da los nombres el panel. */
  readonly cual: Pieza;
  /** Si se está contando esa pieza, o solo es la que hay puesta. */
  readonly seCuenta: boolean;
}

export const REPOSO: Estado = { cual: 'bloque', seCuenta: false };

export const estadoDelPaso = pasosDe<Estado>({
  'de-fuera-a-dentro': (['todos', 'bloque', 'memoria', 'barrera', 'fila', 'hilo'] as const).map((cual) => ({
    cual,
    seCuenta: true,
  })),
}) satisfies EstadoDelPaso<Estado>;

const luzDe = ({ cual, seCuenta }: Estado, pieza: Pieza, cuanta = 0.7): number =>
  seCuenta && cual === pieza ? cuanta : 0;

const SUELO = 0.4;
/** Los hilos de una fila y lo que hay de uno a otro. */
const [HILOS, PASO] = [32, 0.8];
const PRIMERO = -((HILOS - 1) * PASO) / 2;

/** Todos los bloques. Falta uno, que es el que está delante. */
function todos(estado: Estado): readonly Solido[] {
  const [X, Z] = [-9.2, -4];
  const [cuantas, paso]: readonly [V3, V3] = [
    [5, 1, 4],
    [1.75, 1, 1.45],
  ];
  const muchos = (
    id: string,
    alto: number,
    mide: V3,
    corre: number,
    material: 'papel' | 'resina',
  ): Solido => ({
    ...caja(id, 'todos', [X - 3.5, alto, Z - 2.175 + corre], mide, material, { luz: luzDe(estado, 'todos') }),
    copias: { cuantas, paso, menos: [4, 0, 3] },
  });
  return [
    caja('todos/bandeja', 'todos', [X, 0, Z], [9.6, SUELO, 6.4], 'carton', {
      luz: luzDe(estado, 'todos', 0.2),
    }),
    muchos('todos/bloque', SUELO, [1.4, 0.35, 1.1], 0, 'papel'),
    muchos('todos/memoria', SUELO + 0.35, [1.4, 0.12, 0.25], -0.4, 'resina'),
    ...flecha(
      'todos/sale',
      'todos',
      [X + 3.5, SUELO + 0.1, Z + 2.2],
      [X + 3.5, SUELO + 0.5, 0.1],
      { arco: 0.9, radio: 0.11 },
      { luz: luzDe(estado, 'bloque', 1) },
    ),
  ];
}

/** Una fila de hilos, desde el que se diga. */
const fila = (id: string, pieza: Pieza, z: number, desde: number, mas: Mas): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en: [PRIMERO + desde * PASO, SUELO + 0.1, z],
  mide: [0.46, 0.7, 0.46],
  material: 'cobre',
  ...mas,
  copias: { cuantas: [HILOS - desde, 1, 1], paso: [PASO, 1, 1] },
});

function bloque(estado: Estado): readonly Solido[] {
  const ANCHO = 27;
  const suyo = luzDe(estado, 'bloque', 0.5);
  const barrera = { luz: luzDe(estado, 'barrera') };
  return [
    caja('bloque', 'bloque', [0, 0, 3.4], [ANCHO, SUELO, 7.4], 'carton', {
      luz: luzDe(estado, 'bloque', 0.25),
    }),
    caja('bloque/memoria', 'memoria', [0, SUELO, 0.7], [25.6, 0.55, 1.2], 'resina', {
      luz: luzDe(estado, 'memoria'),
    }),
    // Dos postes y un listón. Nadie pasa hasta que han llegado todos.
    ...[-1, 1].map((lado) =>
      caja(`barrera/${String(lado)}`, 'barrera', [lado * 13, SUELO, 2], [0.4, 1.2, 0.5], 'aluminio', barrera),
    ),
    caja('barrera/liston', 'barrera', [0, SUELO + 0.75, 2], [26, 0.25, 0.25], 'oro', barrera),
    ...[3, 4, 5].map((z) => fila(`fila/${String(z)}`, 'bloque', z, 0, { luz: suyo })),
    caja('fila/tira', 'fila', [0, SUELO, 6.25], [26.2, 0.1, 1], 'papel', { luz: luzDe(estado, 'fila', 0.4) }),
    fila('fila/hilos', 'fila', 6.25, 1, { luz: luzDe(estado, 'fila') }),
    {
      id: 'hilo',
      pieza: 'hilo',
      forma: 'cilindro',
      en: [PRIMERO, SUELO + 0.1, 6.25],
      mide: [0.6, 1.2, 0.6],
      material: 'oro',
      luz: luzDe(estado, 'hilo', 1),
    },
  ];
}

/** El panel, inclinado hacia quien lee. Arriba, la pieza, y debajo, un renglón por lenguaje. */
function panel({ cual, seCuenta }: Estado): readonly Solido[] {
  const pieza = seCuenta ? cual : null;
  const [X, Z, GRADOS] = [6.6, -1.2, 48];
  const [CUERPO, RENGLON] = [0.9, 1.4];
  const [subida, retroceso] = [Math.sin((GRADOS * Math.PI) / 180), Math.cos((GRADOS * Math.PI) / 180)];
  /** Un punto del panel: lo que se sube por él desde el suelo. */
  const alto = (sube: number, x: number): V3 => [x, sube * subida, Z - sube * retroceso];
  const giro: V3 = [GRADOS, 0, 0];
  const { rotulo, en } = NOMBRES[cual];
  const filas = LENGUAJES.length + 1;
  const renglon = (i: number): number => (filas - i - 0.5) * RENGLON + 0.15;
  const [izquierda, derecha] = [6.1, 12.5];
  const todo = filas * RENGLON + 0.3;
  const [, fondoY, fondoZ] = alto(todo / 2, X);
  /** El centro de los cinco renglones negros. */
  const tablero = alto((LENGUAJES.length * RENGLON) / 2 + 0.15, X);
  return [
    caja(
      'panel/tabla',
      pieza,
      [X, fondoY - 0.3, fondoZ - 0.2],
      [izquierda + derecha + 0.6, 0.2, todo],
      'aluminio',
      {
        giro,
      },
    ),
    caja(
      'panel/pie',
      pieza,
      [X, 0, alto(todo * 0.8, X)[2] - 0.6],
      [9, todo * 0.8 * subida - 0.5, 0.4],
      'aluminio',
    ),
    tarjeta(
      'panel/rotulo',
      pieza,
      alto(renglon(0), X),
      { renglones: [rotulo], cuerpo: CUERPO, ancho: izquierda + derecha, fondo: RENGLON - 0.1, grosor: 0.12 },
      { giro, luz: seCuenta ? 0.6 : 0 },
    ),
    // De una pieza: con una tarjeta por nombre, la rendija de una a otra se ve en unos renglones y en otros no.
    caja('panel/negro', pieza, tablero, [izquierda + derecha, 0.12, LENGUAJES.length * RENGLON], 'resina', {
      giro,
      impresos: LENGUAJES.flatMap((lenguaje, i) => {
        const baja = (i - (LENGUAJES.length - 1) / 2) * RENGLON;
        return [
          letra(lenguaje, CUERPO, [-derecha / 2, baja], { tinta: 'claro', letra: 'interfaz' }),
          letra(en[i] ?? '', CUERPO, [izquierda / 2, baja], { tinta: 'claro' }),
        ];
      }),
    }),
    caja(
      'panel/raya',
      pieza,
      [X + (izquierda - derecha) / 2, tablero[1] + 0.07, tablero[2] + 0.07],
      [0.12, 0.12, LENGUAJES.length * RENGLON],
      'aluminio',
      { giro },
    ),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...todos(estado), ...bloque(estado), ...panel(estado)], { grados: -7, altura: 43 });
