/**
 * Las siete celdas con un `u32` dentro, en cuadros de 4 bytes, como los que mide `tamanos.rs`. El valor es siempre un
 * pilar negro que sale de la base, `UnsafeCell`, y los demás cuadros son lo que cada una lleva de más para comprobar.
 * Delante están las de un hilo y detrás las de varios, y cada una tiene enfrente a la que hace lo mismo que ella.
 *
 * Al final se retira todo lo que comprueba, y solo queda la base con sus pilares.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PASOS = ['cell', 'oncecell', 'refcell', 'mutex', 'unsafecell'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  readonly toca: Paso | null;
}
export const REPOSO: Estado = { toca: null };
export const estadoDelPaso = pasosDe({
  'quien-comprueba': PASOS.map((toca): Estado => ({ toca })),
}) satisfies EstadoDelPaso<Estado>;

/* ---- Las siete ---- */

interface Celda {
  readonly id: string;
  readonly nombre: string;
  readonly columna: 0 | 1 | 2 | 3;
  readonly fila: 'un hilo' | 'varios hilos';
  /** Los cuadros que lleva además del que guarda el valor. */
  readonly deMas: number;
}
const CELDAS: readonly Celda[] = [
  { id: 'cell', nombre: 'Cell', columna: 0, fila: 'un hilo', deMas: 0 },
  { id: 'oncecell', nombre: 'OnceCell', columna: 1, fila: 'un hilo', deMas: 1 },
  { id: 'refcell', nombre: 'RefCell', columna: 2, fila: 'un hilo', deMas: 3 },
  { id: 'atomico', nombre: 'AtomicU32', columna: 0, fila: 'varios hilos', deMas: 0 },
  { id: 'oncelock', nombre: 'OnceLock', columna: 1, fila: 'varios hilos', deMas: 1 },
  { id: 'rwlock', nombre: 'RwLock', columna: 2, fila: 'varios hilos', deMas: 3 },
  { id: 'mutex', nombre: 'Mutex', columna: 3, fila: 'varios hilos', deMas: 2 },
];

/* ---- La base y los dos escalones ---- */

const ANCHO = 37;
const BASE = 2.4;
const FILAS = {
  'un hilo': { y: BASE + 1.5, z: [-0.6, 4.1], pieza: 'un-hilo' },
  'varios hilos': { y: BASE + 4, z: [-5.3, -0.6], pieza: 'varios-hilos' },
} as const;
/** En cada escalón los nombres van en una cornisa, y los cuadros, detrás y más arriba, para que no los tape nada. */
const CORNISA = { fondo: 1.6, baja: 0.8 } as const;
const CUADRO = 1.8;
const PASO = 8.8;
/** Dónde va el cuadro número `i` de una celda. El primero es el valor. */
function enSuSitio({ columna, fila }: Celda, i: number): V3 {
  const { y, z } = FILAS[fila];
  const x = (columna - 1.5) * PASO + (i - 1.5) * (CUADRO + 0.05);
  return [x, y + CORNISA.baja, z[1] - CORNISA.fondo - 0.2];
}
const NEGRO: Material = 'resina';

/** Lo que se retira al final: sube y se va hacia atrás, para dejar a la vista lo que hay debajo. */
const seRetira = ({ toca }: Estado): V3 => (toca === 'unsafecell' ? [0, 6, -9] : [0, 0, 0]);
const corrido = (solidos: readonly Solido[], [dx, dy, dz]: V3): readonly Solido[] =>
  solidos.map((solido): Solido => {
    const [x, y, z] = solido.en;
    const en: V3 = [x + dx, y + dy, z + dz];
    return solido.forma === 'hilo'
      ? { ...solido, en, hasta: [solido.hasta[0] + dx, solido.hasta[1] + dy, solido.hasta[2] + dz] }
      : { ...solido, en };
  });

function laBase(luz: number): readonly Solido[] {
  return [
    caja('base', 'unsafecell', [0, 0, -0.6], [ANCHO + 0.8, BASE, 10], NEGRO, { luz: luz * 0.4 }),
    caja('base/nombre', 'unsafecell', [0, BASE / 2, 4.48], [19, 0.1, 2.2], NEGRO, {
      giro: [90, 0, 0],
      luz,
      impresos: [letra('UnsafeCell<T>', 2.3, [0, 0], { tinta: 'claro' })],
    }),
    ...CELDAS.map((celda) => {
      const [x, y, z] = enSuSitio(celda, 0);
      return caja(
        `${celda.id}/pilar`,
        'unsafecell',
        [x, BASE, z - 0.75],
        [CUADRO, y - BASE + 0.1, 1.5],
        NEGRO,
        { luz },
      );
    }),
  ];
}
/** Un cuadro. Con letra, el valor. Sin ella, 4 bytes de los que hacen falta para comprobar. */
const tecla = (
  id: string,
  pieza: string | null,
  en: V3,
  dice: string,
  luz: number,
  material: Material,
): Solido =>
  enCuesta(
    caja(id, pieza, en, [CUADRO, 0.45, CUADRO], material, {
      luz,
      impresos: dice === '' ? [] : [letra(dice, 1.65, [0, 0], material === NEGRO ? { tinta: 'claro' } : {})],
    }),
  );

const losEscalones: readonly Solido[] = (['un hilo', 'varios hilos'] as const).flatMap((fila) => {
  const { y, z, pieza } = FILAS[fila];
  const deUno = fila === 'un hilo';
  // El de delante no llega a la derecha: para un solo hilo no hay nada como `Mutex`, porque esperar no serviría.
  const ancho = deUno ? ANCHO - PASO : ANCHO;
  const x = (ancho - ANCHO) / 2;
  const canto = z[1] - CORNISA.fondo;
  return [
    caja(pieza, pieza, [x, BASE, z[1] - CORNISA.fondo / 2], [ancho, y - BASE, CORNISA.fondo], 'carton'),
    caja(
      `${pieza}/tabla`,
      pieza,
      [x, BASE, (z[0] + canto) / 2],
      [ancho, y + CORNISA.baja - BASE, canto - z[0]],
      'carton',
    ),
    caja(
      `${pieza}/nombre`,
      pieza,
      [deUno ? x : 1.5 * PASO, (y + BASE) / 2 + (deUno ? 0 : 0.4), z[1] + 0.07],
      [9.8, 0.1, 1.44],
      NEGRO,
      { giro: [90, 0, 0], impresos: [letra(fila, 1.3, [0, 0], { letra: 'interfaz', tinta: 'claro' })] },
    ),
  ];
});

/** Un cuadro suelto delante de todo, con lo que ocupa. */
const laEscala: readonly Solido[] = [
  tecla('escala/cuadro', null, [10.95, BASE, 4.1], '', 0, 'electrodo'),
  enCuesta(
    caja('escala/dice', null, [15.3, BASE, 4.1], [6.75, 0.2, 1.9], 'papel', {
      impresos: [letra('4 bytes', 1.55)],
    }),
  ),
];

/* ---- Una celda ---- */

/** Una ficha pequeña clavada en un palo, para lo que está prestado. */
function bandera(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { dice, ancho, luz }: { readonly dice: string; readonly ancho: number; readonly luz: number },
): readonly Solido[] {
  return [
    caja(`palo/${id}`, pieza, [x, y, z], [0.16, 0.9, 0.16], 'aluminio', { luz }),
    enCuesta(
      caja(id, pieza, [x, y + 0.75, z + 0.3], [ancho, 0.2, 1.4], 'laca', {
        luz,
        impresos: [letra(dice, 1.15, [0, 0], { tinta: 'claro' })],
      }),
    ),
  ];
}
/** Un tapón, y al lado lo que se sabe con él puesto. */
function tapon(celda: Celda, luz: number): readonly Solido[] {
  const [x, y, z] = enSuSitio(celda, 1);
  const [lado] = enSuSitio(celda, 2.55);
  return [
    {
      id: `${celda.id}/tapon`,
      pieza: celda.id,
      forma: 'cilindro',
      en: [x, y + 0.75, z - 0.75],
      mide: [1.2, 0.8, 1.2],
      material: 'cobre',
      tono: -0.2,
      luz,
    },
    enCuesta(
      caja(`${celda.id}/llena`, celda.id, [lado, y, z - 0.1], [3.5, 0.15, 1.4], 'papel', {
        luz,
        impresos: [letra('llena', 1.05, [0, 0], { letra: 'interfaz' })],
      }),
    ),
  ];
}
function candado([x, y, z]: V3, luz: number): readonly Solido[] {
  return [
    caja('mutex/candado', 'mutex', [x, y, z], [2, 1.3, 0.8], 'cobre', { luz, tono: -0.2, canto: 0.2 }),
    ...[-1, 1].map((lado) =>
      caja(
        `mutex/candado/asa-${String(lado)}`,
        'mutex',
        [x + lado * 0.6, y + 1.3, z],
        [0.24, 0.5, 0.24],
        'aluminio',
        {
          luz,
        },
      ),
    ),
    {
      id: 'mutex/candado/arco',
      pieza: 'mutex',
      forma: 'hilo',
      en: [x - 0.6, y + 1.8, z],
      hasta: [x + 0.6, y + 1.8, z],
      radio: 0.12,
      arco: 0.7,
      material: 'aluminio',
      luz,
    },
  ];
}
/** Un hilo del programa, como un peón. */
const peon = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  material: Material,
  luz: number,
): readonly Solido[] => [
  { id, pieza, forma: 'cilindro', en: [x, y, z], mide: [1, 1.3, 1], material, luz },
  { id: `${id}/cabeza`, pieza, forma: 'esfera', en: [x, y + 1.2, z], mide: [0.9, 0.9, 0.9], material, luz },
];

/** Lo que cada una hace antes de dejar pasar. */
function suMecanismo(celda: Celda, { toca }: Estado): readonly Solido[] {
  const { id } = celda;
  const luz = toca === id ? 1 : 0;
  const [suyo, y, z] = enSuSitio(celda, 0);
  const [libre] = enSuSitio(celda, 3.1);
  switch (id) {
    case 'cell': {
      if (toca !== 'cell') return [];
      const [fuera] = enSuSitio(celda, 2.2);
      return [
        tecla('cell/sale', id, [fuera, y, z], '7', luz, 'papel'),
        ...flecha(
          'cell/flecha',
          id,
          [suyo + 0.5, y + 1.1, z - 0.6],
          [fuera - 0.7, y + 0.9, z - 0.6],
          { radio: 0.12, arco: 1.2 },
          { luz },
        ),
      ];
    }
    case 'oncecell':
    case 'oncelock':
      return tapon(celda, luz);
    case 'refcell':
    case 'rwlock':
      return [
        ...[1, 2].flatMap((cual) =>
          bandera(`${id}/presta-${String(cual)}`, id, [enSuSitio(celda, cual + 0.35)[0], y + 0.8, z - 1.1], {
            dice: '&',
            ancho: 1.5,
            luz,
          }),
        ),
        // Quien quiere escribir se queda fuera, porque hay dos leyendo.
        ...(toca === id
          ? bandera(`${id}/pide`, id, [enSuSitio(celda, 5.4)[0], BASE, z - 1.4], {
              dice: '&mut',
              ancho: 3.4,
              luz,
            })
          : []),
      ];
    case 'atomico':
      return [-1, 1].map((lado) =>
        caja(
          `atomico/grapa-${String(lado)}`,
          id,
          [suyo + lado * (CUADRO / 2 + 0.16), y, z - 0.75],
          [0.28, 1.5, 1.7],
          'aluminio',
          { luz },
        ),
      );
    case 'mutex':
      return [
        ...candado([enSuSitio(celda, 1.5)[0], y + 0.95, z - 0.9], luz),
        ...peon('mutex/hilo-dentro', id, [libre - 0.2, y, z - 0.6], 'cobre', luz),
        // Espera fuera, delante de la celda, y no dentro como el otro.
        ...peon('mutex/hilo-espera', id, [libre + 0.9, BASE, 0.7], 'papel', luz),
      ];
    default:
      return [];
  }
}

function laCelda(celda: Celda, estado: Estado): readonly Solido[] {
  const { id, nombre, deMas } = celda;
  const luz = estado.toca === id ? 1 : 0;
  const [x, y, z] = enSuSitio(celda, 1.5);
  return [
    enCuesta(
      caja(`${id}/nombre`, id, [x, y - CORNISA.baja, z + CORNISA.fondo + 0.05], [7.3, 0.2, 1.4], 'papel', {
        luz,
        impresos: [letra(nombre, 1.1)],
      }),
    ),
    ...Array.from({ length: deMas }, (_, i) =>
      tecla(`${id}/cuadro-${String(i + 1)}`, id, enSuSitio(celda, i + 1), '', luz, 'electrodo'),
    ),
    ...suMecanismo(celda, estado),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const { toca } = estado;
  const luz = toca === 'unsafecell' ? 1 : 0;
  return [
    ...laBase(luz),
    ...laEscala,
    ...CELDAS.map((celda) => {
      const dice = toca === 'cell' && celda.id === 'cell' ? '8' : '7';
      return tecla(`${celda.id}/cuadro-0`, 'unsafecell', enSuSitio(celda, 0), dice, luz, NEGRO);
    }),
    ...corrido([...losEscalones, ...CELDAS.flatMap((celda) => laCelda(celda, estado))], seRetira(estado)),
  ];
}

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
