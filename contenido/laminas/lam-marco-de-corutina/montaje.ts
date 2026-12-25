/**
 * Tres listas, una al lado de otra, con las filas a la misma altura. A la izquierda, la pila de quien llama. En medio, el
 * marco, que es un cajón con siete palabras. A la derecha, el cuerpo de la función, con el salto que ha puesto el
 * compilador delante. Mientras la corutina está parada, a la pila le falta su marco de llamada y el cajón no se mueve.
 *
 * El orden, los nombres de las dos funciones y los valores son los de `dentro-del-marco` con Clang 21.1, desde que está
 * parada en el primer `co_yield` hasta que se para en el segundo. La dirección es la que da ese programa con la
 * aleatorización apagada.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántos pasos de la vuelta se han dado. Con los ocho está parada otra vez. */
  readonly van: number;
  readonly mira?: string;
}

const [LLAMA, LLEGA, ENTRA, MIRA_LA_PARADA, SALTA, SUMA, DEJA, LEE] = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const REPOSO: Estado = { van: LEE };
export const estadoDelPaso = pasosDe<Estado>({
  'una-vuelta': [
    { van: LLAMA, mira: 'quien-llama' },
    { van: LLEGA, mira: 'mango' },
    { van: ENTRA, mira: 'marco/seguir' },
    { van: MIRA_LA_PARADA, mira: 'marco/parada' },
    { van: SALTA, mira: 'codigo' },
    { van: SUMA, mira: 'marco/variables' },
    { van: DEJA, mira: 'marco/promesa' },
    { van: LEE, mira: 'quien-llama' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const ALTO = 0.7;
/** Lo que se ve de lo que ya no está. */
const HUELLA = 0.08;
/** Todo lo que lleva letra sube a la vez, y así los hilos siguen donde estaban. */
const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0 };

/* Las filas y las columnas ------------------------------------------------------------------------- */

const ENTRE_FILAS = 2.35;
const FONDO = 2.15;
const zDe = (fila: number): number => (fila - 3) * ENTRE_FILAS;
const LARGO = 6 * ENTRE_FILAS + FONDO;
/** Cuanto más lejos, más grande la letra. */
const cuerpoDe = (fila: number): number => 1.48 - 0.03 * fila;

interface Columna {
  readonly x: number;
  readonly ancho: number;
}
const PILA: Columna = { x: -19.3, ancho: 15.6 };
const MARCO: Columna = { x: 0.4, ancho: 18.8 };
const CODIGO: Columna = { x: 20, ancho: 15.4 };
const bordes = ({ x, ancho }: Columna): readonly [izquierda: number, derecha: number] => [
  x - ancho / 2,
  x + ancho / 2,
];

interface Renglon {
  readonly id: string;
  readonly pieza: string;
  readonly fila: number;
  readonly columna: Columna;
  readonly material: Material;
  readonly luz: number;
  readonly alto?: number;
  /** El nombre a la izquierda y lo que vale a la derecha. Si solo hay uno, va en medio. */
  readonly dice: readonly string[];
  readonly letra?: Impreso['letra'];
}

/** Una ficha del ancho de su columna, con un nombre y su valor. */
function renglon({
  id,
  pieza,
  fila,
  columna: { x, ancho },
  material,
  luz,
  alto = ALTO,
  dice,
  letra: cual = 'codigo',
}: Renglon): Solido {
  const [nombre = '', valor] = dice;
  const util = ancho - 0.6;
  const cuerpo = cuerpoDe(fila);
  return caja(id, pieza, [x, SUELO, zDe(fila)], [util, alto + 0.5 * luz, FONDO], material, {
    luz,
    impresos: [
      letra(nombre, cuerpo, [valor === undefined ? 0 : -util / 4, 0], { letra: cual }),
      ...(valor === undefined || valor === '' ? [] : [letra(valor, cuerpo, [util / 4, 0])]),
    ],
    ...SUBE,
  });
}

/* La pila de quien llama --------------------------------------------------------------------------- */

function laPila({ van, mira }: Estado): readonly Solido[] {
  const luz = mira === 'quien-llama' ? 1 : 0;
  const corre = van >= ENTRA && van < LEE;
  const comun = { columna: PILA, pieza: 'quien-llama', luz } as const;
  return [
    renglon({
      ...comun,
      id: 'main',
      fila: 0,
      material: 'resina',
      dice: ['main', van < LEE ? 'resume()' : ''],
    }),
    renglon({
      ...comun,
      id: 'el-mango',
      pieza: 'mango',
      fila: 1,
      material: 'papel',
      luz: mira === 'mango' ? 1 : 0,
      dice: ['marco', '0x465c70'],
    }),
    renglon({
      ...comun,
      id: 'valor',
      fila: 2,
      material: 'oro',
      dice: ['valor', van >= LEE ? '0x107' : '0x100'],
    }),
    // Su marco de llamada está solo mientras corre.
    renglon({
      ...comun,
      id: 'llamada',
      fila: 4,
      material: corre ? 'resina' : 'carton',
      alto: corre ? ALTO : HUELLA,
      luz: corre ? luz : 0,
      dice: [corre ? 'de_siete_en_siete' : 'solo mientras corre'],
      letra: corre ? 'codigo' : 'interfaz',
    }),
    renglon({
      ...comun,
      id: 'vuelta',
      fila: 5,
      material: corre ? 'resina' : 'carton',
      alto: corre ? ALTO : HUELLA,
      luz: corre ? luz : 0,
      dice: [corre ? 'vuelve a main' : ''],
    }),
  ];
}

/* El marco ----------------------------------------------------------------------------------------- */

const DESPLAZAMIENTO = 3.6;
/** Donde van las palabras, a la derecha de los números de byte. */
const PALABRAS: Columna = {
  x: MARCO.x + DESPLAZAMIENTO / 2,
  ancho: MARCO.ancho - DESPLAZAMIENTO,
};

function elMarco({ van, mira }: Estado): readonly Solido[] {
  const [antes, ahora] = ['0x100', '0x107'];
  const palabras: readonly (readonly [string, string, string, string, Material])[] = [
    ['seguir', 'marco/seguir', 'seguir', '.resume', 'aluminio'],
    ['destruir', 'marco/destruir', 'destruir', '.destroy', 'aluminio'],
    ['promesa', 'marco/promesa', 'promesa', van >= DEJA ? ahora : antes, 'oro'],
    ['desde', 'marco/parametros', 'desde', '0x100', 'papel'],
    ['hasta', 'marco/parametros', 'hasta', '0x10c', 'papel'],
    ['n', 'marco/variables', 'n', van >= SUMA ? ahora : antes, 'cobre'],
    ['parada', 'marco/parada', 'parada', '1', 'resina'],
  ];
  const [izquierda] = bordes(MARCO);
  return palabras.flatMap(([id, pieza, nombre, valor, material], fila) => {
    const luz = mira === pieza ? 1 : 0;
    return [
      renglon({ id, pieza, fila, columna: PALABRAS, material, luz, dice: [nombre, valor] }),
      caja(
        `byte-${id}`,
        pieza,
        [izquierda + DESPLAZAMIENTO / 2 + 0.2, SUELO, zDe(fila)],
        [DESPLAZAMIENTO - 0.5, 0.05, FONDO],
        'carton',
        { impresos: [letra(`+${String(fila * 8)}`, cuerpoDe(fila) - 0.08, [0, 0], { letra: 'interfaz' })] },
      ),
    ];
  });
}

/** El cajón: el fondo y sus cuatro lados. El de delante es más bajo, para que se vea lo que hay. */
function elCajon({ mira }: Estado): readonly Solido[] {
  const [izquierda, derecha] = bordes(MARCO);
  const [grueso, fondo] = [0.3, LARGO + 0.4];
  const comun: Mas = { luz: mira === 'marco' ? 0.6 : 0 };
  const lado = (id: string, en: V3, mide: V3): Solido => caja(id, 'marco', en, mide, 'carton', comun);
  return [
    lado('cajon', [MARCO.x, 0, 0], [MARCO.ancho + 0.2, SUELO, fondo]),
    lado('cajon-izquierda', [izquierda - 0.25, 0, 0], [grueso, 1.3, fondo + 2 * grueso]),
    lado('cajon-derecha', [derecha + 0.25, 0, 0], [grueso, 1.3, fondo + 2 * grueso]),
    lado('cajon-detras', [MARCO.x, 0, -fondo / 2 - grueso / 2], [MARCO.ancho + 0.2, 1.3, grueso]),
    lado('cajon-delante', [MARCO.x, 0, fondo / 2 + grueso / 2], [MARCO.ancho + 0.2, 0.7, grueso]),
  ];
}

/* El cuerpo ---------------------------------------------------------------------------------------- */

const LINEAS = [
  { id: 'salto', fila: 0, texto: 'switch (parada)' },
  { id: 'empezar', fila: 3, texto: '0: n = desde' },
  { id: 'comprobar', fila: 4, texto: 'n <= hasta' },
  { id: 'dar', fila: 5, texto: 'co_yield n' },
  { id: 'sumar', fila: 6, texto: '1: n += 7' },
] as const;

/** La línea que se está ejecutando en cada paso. */
const EN_MARCHA: Readonly<Record<number, (typeof LINEAS)[number]['id']>> = {
  [MIRA_LA_PARADA]: 'salto',
  [SALTA]: 'sumar',
  [SUMA]: 'sumar',
  [DEJA]: 'dar',
};

const elCuerpo = ({ van }: Estado): readonly Solido[] =>
  LINEAS.map(({ id, fila, texto }) =>
    renglon({
      id: `linea-${id}`,
      pieza: 'codigo',
      fila,
      columna: CODIGO,
      material: id === 'salto' ? 'resina' : 'aluminio',
      luz: EN_MARCHA[van] === id ? 1 : 0,
      alto: 0.5,
      dice: [texto],
    }),
  );

/* Los hilos ---------------------------------------------------------------------------------------- */

/** Cada uno sale en su paso, y solo entonces brilla. */
function losHilos({ van, mira }: Estado): readonly Solido[] {
  const [, finDeLaPila] = bordes(PILA);
  const [marco, finDelMarco] = bordes(MARCO);
  const [codigo, finDelCodigo] = bordes(CODIGO);
  const y = SUELO + ALTO;
  const hilo = (
    id: string,
    pieza: string,
    desde: readonly [x: number, fila: number],
    hasta: readonly [x: number, fila: number],
    cuando: number,
    arco = 0.7,
  ): readonly Solido[] =>
    flecha(
      `hilo-${id}`,
      pieza,
      [desde[0], y, zDe(desde[1])],
      [hasta[0], y - 0.15, zDe(hasta[1])],
      { tendida: van >= cuando, arco, radio: 0.12 },
      { ...SUBE, luz: mira !== undefined && van === cuando ? 1 : 0 },
    );
  return [
    ...hilo('mango', 'mango', [finDeLaPila - 0.7, 1], [marco + 0.6, 0.1], LLEGA),
    ...hilo('promesa', 'marco/promesa', [marco + 0.6, 2], [finDeLaPila - 0.8, 2], LEE),
    ...hilo('seguir', 'marco/seguir', [finDelMarco - 0.7, 0], [codigo + 0.6, 0], ENTRA),
    ...hilo('desde', 'marco/parametros', [finDelMarco - 0.7, 3], [codigo + 0.6, 3], DEJA),
    ...hilo('hasta', 'marco/parametros', [finDelMarco - 0.7, 4], [codigo + 0.6, 4], DEJA),
    ...hilo('n', 'marco/variables', [finDelMarco - 0.7, 5], [codigo + 0.6, 5.75], SUMA),
    ...hilo('parada', 'marco/parada', [finDelMarco - 0.7, 6], [codigo + 0.6, 6.2], MIRA_LA_PARADA),
    // Por fuera de las líneas que no se ejecutan.
    ...hilo('salto', 'codigo', [finDelCodigo - 0.6, 0.2], [finDelCodigo - 0.6, 5.8], SALTA, 2),
  ];
}

/* Todo junto --------------------------------------------------------------------------------------- */

const SUELOS = [
  caja('suelo-de-la-pila', 'quien-llama', [PILA.x, 0, 0], [PILA.ancho, SUELO, LARGO + 0.8], 'carton'),
  caja('suelo-del-codigo', 'codigo', [CODIGO.x, 0, 0], [CODIGO.ancho, SUELO, LARGO + 0.8], 'carton'),
];

const todo = (estado: Estado): readonly Solido[] => [
  ...SUELOS,
  ...elCajon(estado),
  ...laPila(estado),
  ...elMarco(estado),
  ...elCuerpo(estado),
  ...losHilos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -8, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
