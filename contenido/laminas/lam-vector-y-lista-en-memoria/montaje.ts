/**
 * La memoria, a escala: cada casilla son ocho bytes. Atrás, el trozo del vector, con los nueve números pegados y siete
 * casillas libres. Delante, los nodos de la lista. En lo que ocupa el trozo de atrás caben cuatro. Debajo de cada renglón
 * van las líneas de caché, y en cada una pone lo que cabe.
 *
 * A la izquierda están los dos objetos, con tres casillas cada uno. Lo que guarda una dirección es de cobre, y de ahí sale
 * un cordel hasta el sitio al que apunta.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const NUMEROS = [3, 14, 15, 92, 65, 35, 89, 79, 32] as const;
const NUEVO = 38;
/** Al meterlos de uno en uno, el trozo se ha ido doblando hasta aquí. */
const CABEN = 16;

export interface Estado {
  /** Los que hay escritos en el vector, y hasta dónde dice él que llegan. */
  readonly escritos: number;
  readonly fin: number;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const HAY = NUMEROS.length;
export const REPOSO: Estado = { escritos: HAY, fin: HAY, luces: [] };
const del = (que: string, desde: number, hasta: number): readonly string[] =>
  Array.from({ length: hasta - desde }, (_, i) => `${que}-${String(desde + i)}`);

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'recorrer-el-vector': [
    { ...REPOSO, luces: ['vector-inicio', 'cordel-inicio', 'numero-0'] },
    { ...REPOSO, luces: ['linea-0', ...del('numero', 0, 8)] },
    { ...REPOSO, luces: [...del('numero', 1, 8), 'linea-1'] },
    { ...REPOSO, luces: ['vector-fin', 'cordel-fin'] },
  ],
  'recorrer-la-lista': [
    { ...REPOSO, luces: ['lista-primero', 'cordel-primero'] },
    { ...REPOSO, luces: ['guardado-0', 'linea-de-la-lista-0'] },
    { ...REPOSO, luces: ['siguiente-0', 'cordel-siguiente-0'] },
    { ...REPOSO, luces: ['nodo-1', 'siguiente-1', 'anterior-1', 'guardado-1'] },
  ],
  'meter-uno-al-final': [
    { ...REPOSO, luces: ['vector-fin', 'cordel-fin'] },
    { ...REPOSO, luces: ['vector-tope', 'cordel-tope'] },
    { ...REPOSO, escritos: HAY + 1, luces: [`numero-${String(HAY)}`] },
    { escritos: HAY + 1, fin: HAY + 1, luces: ['vector-fin', 'cordel-fin'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

/** Lo que ocupan ocho bytes, con su aire. */
const PASO = 1.86;
const CASILLA = { ancho: PASO - 0.12, alto: 0.5, fondo: 2.1 } as const;
const TABLA = 0.35;
/** Lo que cabe en una línea de la caché, en casillas. */
const LINEA = 8;
/** Los nodos que caben en lo que ocupa el trozo del vector, y las casillas de cada uno: su cabecera y las tres suyas. */
const NODOS = 4;
const DEL_NODO = 4;

const { giro, punto } = atril([0, 0, 5.4], 34);
/** Lo que sube cada renglón por la cuesta. */
const DE_LA_LISTA = 3.1;
const DEL_VECTOR = DE_LA_LISTA + 6.6;

/** El objeto, a la izquierda. La memoria empieza en la cabecera, una casilla antes de la primera. */
const IZQUIERDA = -20.4;
const xDelObjeto = (cual: number): number => IZQUIERDA + 0.45 + (cual + 0.5) * PASO;
const xDe = (columna: number): number => IZQUIERDA + 9.2 + (columna + 1.5) * PASO;
const ENCIMA = TABLA + CASILLA.alto;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

interface Casilla {
  readonly id: string;
  readonly pieza: string;
  readonly x: number;
  readonly sube: number;
  readonly dice?: string;
  readonly material?: Solido['material'];
  readonly mas?: Mas;
}

/** Ocho bytes. */
const casilla = (
  estado: Estado,
  { id, pieza, x, sube, dice = '', material = 'papel', mas = {} }: Casilla,
): Solido =>
  caja(id, pieza, punto(x, sube, TABLA), [CASILLA.ancho, CASILLA.alto, CASILLA.fondo], material, {
    giro,
    luz: luzDe(estado, id),
    impresos: dice === '' ? [] : [letra(dice, 1.2)],
    aparte: [0, 0.9, 0.5],
    ...mas,
  });

const tabla = (
  id: string,
  pieza: string,
  desde: number,
  hasta: number,
  sube: number,
  fondo: number,
): Solido =>
  caja(id, pieza, punto((desde + hasta) / 2, sube), [hasta - desde, TABLA, fondo], 'carton', { giro });

/** Sesenta y cuatro bytes, por delante de lo que hay en ellos. */
const linea = (
  estado: Estado,
  id: string,
  pieza: string | null,
  [desde, hasta]: readonly [number, number],
  sube: number,
  dice: string,
): Solido =>
  caja(
    id,
    pieza,
    punto((xDe(desde) + xDe(hasta)) / 2, sube - 1.75, TABLA),
    [xDe(hasta) - xDe(desde) + CASILLA.ancho, 0.16, 1.05],
    'aluminio',
    {
      giro,
      luz: luzDe(estado, id),
      impresos: dice === '' ? [] : [letra(dice, 1.08, [0, 0], { letra: 'interfaz' })],
    },
  );

/** El nombre de un objeto, delante de sus tres casillas. */
const elLetrero = (cual: 'vector' | 'lista', sube: number): Solido =>
  caja(
    `letrero-${cual}`,
    cual,
    punto(xDelObjeto(1), sube - 1.75, TABLA),
    [3 * PASO - 0.2, 0.1, 1.05],
    'papel',
    {
      ...{ giro, impresos: [letra(cual, 1.1, [0, 0], { letra: 'interfaz' })] },
    },
  );

/* ---- El vector ---- */

function elVector(estado: Estado): readonly Solido[] {
  const sube = DEL_VECTOR;
  const detras = sube + CASILLA.fondo / 2 - 0.15;
  /** De una casilla del objeto a la dirección que guarda, por detrás de los números. */
  const cordel = (cual: number, que: string, x: number, arco: number): readonly Solido[] =>
    flecha(
      `cordel-${que}`,
      `vector/${que}`,
      punto(xDelObjeto(cual), detras, ENCIMA),
      punto(x, detras, ENCIMA),
      { arco, radio: 0.1 },
      { luz: Math.max(0.1, luzDe(estado, `cordel-${que}`)) },
    );
  return [
    tabla('objeto-vector', 'vector', IZQUIERDA, IZQUIERDA + 0.9 + 3 * PASO, sube - 0.55, 4),
    elLetrero('vector', sube),
    ...['inicio', 'fin', 'tope'].map((que, cual) =>
      casilla(estado, {
        ...{ id: `vector-${que}`, pieza: `vector/${que}`, x: xDelObjeto(cual), sube, material: 'cobre' },
      }),
    ),
    tabla('trozo', 'trozo', xDe(-1) - PASO * 0.62, xDe(CABEN - 1) + PASO * 0.62, sube - 0.55, 4),
    casilla(estado, { id: 'cabecera-del-trozo', pieza: 'cabecera', x: xDe(-1), sube, material: 'resina' }),
    ...Array.from({ length: CABEN }, (_, i) => {
      const escrito = i < estado.escritos;
      const numero = NUMEROS[i] ?? NUEVO;
      return casilla(estado, {
        ...{ id: `numero-${String(i)}`, pieza: i < HAY ? 'trozo/numero' : 'trozo/libres' },
        ...{ x: xDe(i), sube, dice: escrito ? String(numero) : '' },
        material: escrito ? 'papel' : 'aluminio',
        mas: { tono: escrito ? 0 : 0.25, ejemplar: String(i) },
      });
    }),
    linea(estado, 'linea-0', 'trozo/linea', [0, LINEA - 1], sube, 'una línea, ocho números'),
    linea(estado, 'linea-1', 'trozo/linea', [LINEA, 2 * LINEA - 1], sube, 'otra línea'),
    ...cordel(0, 'inicio', xDe(0), 1.1),
    ...cordel(1, 'fin', xDe(estado.fin), 2),
    ...cordel(2, 'tope', xDe(CABEN - 1) + PASO / 2, 2.9),
  ];
}

/* ---- La lista ---- */

const enElBorde = CASILLA.fondo / 2 - 0.15;
/** La columna de una casilla de un nodo. La 0 es la de su cabecera. */
const columnaDe = (nodo: number, cual: number): number => nodo * DEL_NODO + cual - 1;
/** Donde siguen los que no se dibujan. */
const RESTO = { x: xDe(CABEN - 1) + 1.1, ancho: 4.6 } as const;

function elNodo(estado: Estado, nodo: number): readonly Solido[] {
  const [sube, suyo] = [DE_LA_LISTA, String(nodo)];
  const x = (cual: number): number => xDe(columnaDe(nodo, cual));
  const suelta = (id: string, pieza: string, cual: number, mas: Partial<Casilla> = {}): Solido =>
    casilla(estado, {
      ...{ id: `${id}-${suyo}`, pieza, x: x(cual), sube },
      ...mas,
      mas: { ejemplar: suyo, ...mas.mas },
    });
  /** El de ir va por detrás de las casillas y el de volver, por delante. */
  const cordel = (que: 'siguiente' | 'anterior', hastaX: number): readonly Solido[] => {
    const vuelve = que === 'anterior';
    const lado = vuelve ? -enElBorde : enElBorde;
    return flecha(
      `cordel-${que}-${suyo}`,
      `nodo/${que}`,
      punto(x(vuelve ? 2 : 1), sube + lado, ENCIMA),
      punto(hastaX, sube + lado, ENCIMA),
      { arco: vuelve ? 0.35 : 1, radio: vuelve ? 0.07 : 0.1, material: vuelve ? 'aluminio' : 'electrodo' },
      { ejemplar: suyo, luz: luzDe(estado, `cordel-${que}-${suyo}`) },
    );
  };
  return [
    suelta('cabecera', 'cabecera', 0, { material: 'resina', mas: { ejemplar: `nodo-${suyo}` } }),
    // El nodo son las tres que van detrás de su cabecera.
    caja(
      `nodo-${suyo}`,
      'nodo',
      punto(x(2), sube, TABLA),
      [3 * PASO - 0.04, 0.14, CASILLA.fondo + 0.34],
      'plastico',
      { giro, ejemplar: suyo, luz: luzDe(estado, `nodo-${suyo}`) },
    ),
    suelta('siguiente', 'nodo/siguiente', 1, { material: 'cobre' }),
    suelta('anterior', 'nodo/anterior', 2, { material: 'cobre', mas: { tono: 0.5 } }),
    suelta('guardado', 'nodo/numero', 3, { dice: String(NUMEROS[nodo] ?? NUEVO) }),
    ...cordel('siguiente', nodo + 1 < NODOS ? xDe(columnaDe(nodo + 1, 1)) - 0.5 : RESTO.x),
    // Delante del primero está el centinela, que va dentro del objeto.
    ...cordel('anterior', nodo > 0 ? xDe(columnaDe(nodo - 1, 3)) : xDelObjeto(2) + CASILLA.ancho / 2),
  ];
}

function laLista(estado: Estado): readonly Solido[] {
  const sube = DE_LA_LISTA;
  const cordel = (que: 'primero' | 'ultimo', cual: number, hastaX: number, arco: number): readonly Solido[] =>
    flecha(
      `cordel-${que}`,
      `lista/${que}`,
      punto(xDelObjeto(cual), sube + enElBorde, ENCIMA),
      punto(hastaX, sube + enElBorde, ENCIMA),
      { arco, radio: 0.1 },
      { luz: Math.max(0.1, luzDe(estado, `cordel-${que}`)) },
    );
  return [
    tabla('objeto-lista', 'lista', IZQUIERDA, IZQUIERDA + 0.9 + 3 * PASO, sube - 0.55, 4),
    elLetrero('lista', sube),
    casilla(estado, {
      id: 'lista-primero',
      pieza: 'lista/primero',
      x: xDelObjeto(0),
      sube,
      material: 'cobre',
    }),
    casilla(estado, { id: 'lista-ultimo', pieza: 'lista/ultimo', x: xDelObjeto(1), sube, material: 'cobre' }),
    casilla(estado, {
      id: 'lista-cuantos',
      pieza: 'lista/cuantos',
      x: xDelObjeto(2),
      sube,
      dice: String(HAY),
    }),
    tabla('memoria-de-la-lista', 'nodo', xDe(-1) - PASO * 0.62, RESTO.x + RESTO.ancho, sube - 0.55, 4),
    linea(estado, 'linea-de-la-lista-0', null, [0, LINEA - 1], sube, 'una línea, dos nodos'),
    linea(estado, 'linea-de-la-lista-1', null, [LINEA, 2 * LINEA - 1], sube, 'otra línea'),
    ...Array.from({ length: NODOS }, (_, nodo) => elNodo(estado, nodo)).flat(),
    caja(
      'los-demas',
      'nodo',
      punto(RESTO.x + RESTO.ancho / 2 - 0.15, sube, TABLA),
      [RESTO.ancho - 0.6, 0.12, CASILLA.fondo],
      'papel',
      {
        giro,
        impresos: [
          letra('y otros', 1, [0, -0.5], { letra: 'interfaz' }),
          letra('cinco', 1, [0, 0.55], { letra: 'interfaz' }),
        ],
      },
    ),
    ...cordel('primero', 0, xDe(columnaDe(0, 1)) - 0.6, 1.3),
    ...cordel('ultimo', 1, RESTO.x + 0.5, 3),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [...elVector(estado), ...laLista(estado)];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 34 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
