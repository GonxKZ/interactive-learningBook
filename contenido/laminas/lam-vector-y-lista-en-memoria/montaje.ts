/**
 * La memoria, a escala: cada casilla son ocho bytes. Atrás, el trozo del vector, con los nueve números pegados y siete
 * casillas libres. Delante, los nodos de la lista. En lo que ocupa el trozo de atrás caben cuatro. Debajo de cada renglón
 * van las líneas de caché, y en cada una pone lo que cabe.
 *
 * A la izquierda están los dos objetos, con tres casillas cada uno. Lo que guarda una dirección es de cobre, y de ahí sale
 * un cordel hasta el sitio al que apunta.
 *
 * En una mudanza, el trozo de antes está detrás del nuevo. Un nodo que entra se pone delante de todo, donde no lo tapa
 * ningún cordel: puede estar en cualquier sitio, porque a él se llega por su dirección.
 */
import { atril, caja, conCamara, dePie, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CABEN, REPOSO } from './casos.ts';
import type { Cual, Destino, Estado, Nodo, Trozo } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/* ---- Las medidas ---- */

/** Lo que ocupan ocho bytes, con su aire. */
const PASO = 1.86;
const CASILLA = { ancho: PASO - 0.12, alto: 0.5, fondo: 2.1 } as const;
/** Lo que se levanta un número cuando se habla de él. */
const SE_LEVANTA = 0.18;
const TABLA = 0.35;
/** Lo que mide la letra. Con esta se leen todos los números a la vez, también en un teléfono, y no unos sí y otros no. */
const LETRA = { numero: 1.65, letrero: 1.6, resto: 1.75 } as const;
/** Una tira con letra, por delante de las casillas. */
const TIRA = { baja: 2, fondo: 1.5 } as const;
/** Lo que cabe en una línea de la caché, en casillas. */
const LINEA = 8;
/** Las casillas de un nodo: su cabecera y las tres suyas. */
const DEL_NODO = 4;

const { giro, punto } = atril([0, 0, 5.4], 34);
/** Un renglón de casillas: en qué cuesta está y lo que sube por ella. */
interface Renglon {
  readonly cuesta: typeof punto;
  readonly sube: number;
}
const DE_LA_LISTA: Renglon = { cuesta: punto, sube: 3.1 };
const DEL_VECTOR: Renglon = { cuesta: punto, sube: 10.5 };
const DEL_VIEJO: Renglon = { cuesta: punto, sube: 15.3 };
/** El nodo que entra tiene delante una cuesta para él solo. */
const DEL_NUEVO: Renglon = { cuesta: atril([0, 0, 10.3], 34).punto, sube: 1.35 };
/** Un sitio de un renglón, con lo que baja hacia el lector y lo que está por encima del cartón. */
const en = ({ cuesta, sube }: Renglon, x: number, baja = 0, encima = 0): V3 => cuesta(x, sube - baja, encima);

/** El objeto, a la izquierda. La memoria empieza en la cabecera, una casilla antes de la primera. */
const IZQUIERDA = -20.4;
const DEL_OBJETO = [IZQUIERDA, IZQUIERDA + 0.9 + 3 * PASO] as const;
const xDelObjeto = (cual: number): number => IZQUIERDA + 0.45 + (cual + 0.5) * PASO;
const xDe = (columna: number): number => IZQUIERDA + 9.2 + (columna + 1.5) * PASO;
const ENCIMA = TABLA + CASILLA.alto;
/** Un cordel sale de encima de la casilla que guarda la dirección, y acaba en el cartón, al lado de la que tiene escrita. */
const enElBorde = CASILLA.fondo / 2 - 0.15;
const AL_LADO = CASILLA.fondo / 2 + 0.2;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

interface Casilla {
  readonly id: string;
  readonly pieza: string;
  readonly x: number;
  readonly renglon: Renglon;
  readonly dice?: string;
  readonly material?: Solido['material'];
  readonly mas?: Mas;
}

/** Ocho bytes. */
const casilla = (
  estado: Estado,
  { id, pieza, x, renglon, dice = '', material = 'papel', mas = {} }: Casilla,
): Solido => {
  const luz = luzDe(estado, id);
  const alto = CASILLA.alto + (material === 'papel' ? SE_LEVANTA * luz : 0);
  return caja(id, pieza, en(renglon, x, 0, TABLA), [CASILLA.ancho, alto, CASILLA.fondo], material, {
    giro,
    luz,
    impresos: dice === '' ? [] : [letra(dice, LETRA.numero)],
    aparte: [0, 0.9, 0.5],
    ...mas,
  });
};

/** El cartón de un renglón, con sitio para las casillas y para la tira que llevan delante. */
const DE_UN_RENGLON = { baja: 0.78, fondo: 4.45 } as const;
const SIN_TIRA = { baja: 0, fondo: 2.6 } as const;
const tabla = (
  id: string,
  pieza: string,
  [desde, hasta]: readonly [desde: number, hasta: number],
  renglon: Renglon,
  { baja, fondo }: { readonly baja: number; readonly fondo: number } = DE_UN_RENGLON,
): Solido =>
  caja(id, pieza, en(renglon, (desde + hasta) / 2, baja), [hasta - desde, TABLA, fondo], 'carton', { giro });

interface Tira {
  readonly id: string;
  readonly pieza: string | null;
  /** De qué columna a qué columna. */
  readonly de: readonly [number, number];
  readonly renglon: Renglon;
  readonly dice: string;
}

/**
 * Sesenta y cuatro bytes, por delante de lo que hay en ellos. Mientras se suma, dice por cuánto va, y si le van a pasar
 * cordeles por encima se queda en blanco.
 */
function linea(estado: Estado, { id, pieza, de: [desde, hasta], renglon, dice }: Tira): Solido {
  const pone = estado.cuenta[id] ?? dice;
  return caja(
    id,
    pieza,
    en(renglon, (xDe(desde) + xDe(hasta)) / 2, TIRA.baja, TABLA),
    [xDe(hasta) - xDe(desde) + CASILLA.ancho, 0.16, TIRA.fondo],
    'aluminio',
    {
      giro,
      luz: luzDe(estado, id),
      impresos: pone === '' ? [] : [letra(pone, LETRA.letrero, [0, 0], { letra: 'interfaz' })],
    },
  );
}

/** El nombre de un objeto, delante de sus tres casillas. */
const elLetrero = (cual: 'vector' | 'lista', renglon: Renglon): Solido =>
  caja(
    `letrero-${cual}`,
    cual,
    en(renglon, xDelObjeto(1), TIRA.baja, TABLA),
    [3 * PASO - 0.2, 0.1, TIRA.fondo],
    'papel',
    {
      ...{ giro, impresos: [letra(cual, LETRA.letrero, [0, 0], { letra: 'interfaz' })] },
    },
  );

/** Un sitio en un renglón, y por qué borde de la casilla se entra o se sale: así el cordel no pasa por encima de su letra. */
type Lugar = readonly [x: number, renglon: Renglon, borde: 'de-detras' | 'de-delante'];

/** De una casilla a otra, por encima. */
interface Cordel {
  readonly de: Lugar;
  readonly a: Lugar;
  readonly arco: number;
  /** Los que van a la de antes son más finos. */
  readonly vuelve?: boolean;
  readonly ejemplar?: string;
  /** Los del objeto se ven siempre un poco encendidos. */
  readonly luzMinima?: number;
}
function cordel(
  estado: Estado,
  id: string,
  pieza: string,
  { de, a, arco, vuelve = false, ejemplar, luzMinima = 0 }: Cordel,
): readonly Solido[] {
  const donde = ([x, renglon, borde]: Lugar, baja: number, encima: number): V3 =>
    en(renglon, x, borde === 'de-delante' ? baja : -baja, encima);
  return flecha(
    `cordel-${id}`,
    pieza,
    donde(de, enElBorde, ENCIMA),
    donde(a, AL_LADO, TABLA + 0.25),
    { arco, radio: vuelve ? 0.07 : 0.1, material: vuelve ? 'aluminio' : 'electrodo' },
    {
      luz: Math.max(luzMinima, luzDe(estado, `cordel-${id}`)),
      ...(ejemplar !== undefined && { ejemplar }),
    },
  );
}

/* ---- El vector ---- */

/** Un trozo de memoria con sus casillas: las escritas llevan su número y las demás están vacías. */
function elTrozo(estado: Estado, cual: 'trozo' | 'viejo', { caben, dice }: Trozo): readonly Solido[] {
  const viejo = cual === 'viejo';
  const { leida } = estado.vector;
  const renglon = viejo ? DEL_VIEJO : DEL_VECTOR;
  const prefijo = viejo ? 'viejo' : 'numero';
  // Un trozo de otro tamaño es otro trozo, y no este estirado.
  const nombre = `${cual}-de-${String(caben)}`;
  return [
    // El de antes ya no lleva debajo sus líneas.
    tabla(
      nombre,
      'trozo',
      [xDe(-1) - PASO * 0.62, xDe(caben - 1) + PASO * 0.62],
      renglon,
      viejo ? SIN_TIRA : DE_UN_RENGLON,
    ),
    casilla(estado, {
      ...{ id: `cabecera-de-${nombre}`, pieza: 'cabecera', x: xDe(-1), renglon, material: 'resina' },
    }),
    ...Array.from({ length: caben }, (_, i) => {
      const numero = dice[i] ?? null;
      const x = xDe(i);
      return numero === null
        ? casilla(estado, {
            ...{ id: `libre-de-${nombre}-${String(i)}`, pieza: 'trozo/libres', x, renglon },
            ...(i === leida && { dice: '?' }),
            ...{
              material: 'aluminio',
              mas: { tono: 0.25, ejemplar: `libre-${String(i)}`, ...(i === leida && { luz: 1 }) },
            },
          })
        : casilla(estado, {
            ...{ id: `${prefijo}-${String(numero)}`, pieza: 'trozo/numero', x, renglon },
            ...{ dice: String(numero), mas: { ejemplar: String(i) } },
          });
    }),
  ];
}

function elVector(estado: Estado): readonly Solido[] {
  const { trozo, viejo, apunta, fin, guardada } = estado.vector;
  const renglon = DEL_VECTOR;
  const suyo = apunta === 'viejo' ? viejo : trozo;
  /** De una casilla del objeto a la dirección que guarda. Al trozo de antes, que está detrás, se llega por delante. */
  const direccion = (cual: number, que: string, x: number, arco: number): readonly Solido[] => {
    if (suyo === null) return [];
    const [a, alto]: readonly [Lugar, number] =
      apunta === 'viejo'
        ? [[x, DEL_VIEJO, 'de-delante'], 0.5 + 0.2 * cual]
        : [[x, DEL_VECTOR, 'de-detras'], arco];
    return cordel(estado, que, `vector/${que}`, {
      ...{ de: [xDelObjeto(cual), renglon, 'de-detras'], a, arco: alto, luzMinima: 0.1 },
    });
  };
  const caben = trozo?.caben ?? 0;
  return [
    tabla('objeto-vector', 'vector', DEL_OBJETO, renglon),
    elLetrero('vector', renglon),
    ...['inicio', 'fin', 'tope'].map((que, cual) =>
      casilla(estado, {
        ...{ id: `vector-${que}`, pieza: `vector/${que}`, x: xDelObjeto(cual), renglon, material: 'cobre' },
        dice: suyo === null ? '0' : '',
      }),
    ),
    ...(trozo === null ? [] : elTrozo(estado, 'trozo', trozo)),
    ...(viejo === null ? [] : elTrozo(estado, 'viejo', viejo)),
    ...[
      { id: 'linea-0', de: [0, LINEA - 1], dice: 'una línea, ocho números' } as const,
      { id: 'linea-1', de: [LINEA, 2 * LINEA - 1], dice: 'otra línea' } as const,
    ].flatMap((una) => (una.de[1] < caben ? [linea(estado, { ...una, pieza: 'trozo/linea', renglon })] : [])),
    ...direccion(0, 'inicio', xDe(0), 1.1),
    ...direccion(1, 'fin', xDe(fin) - (fin === suyo?.caben ? PASO / 2 : 0), 2),
    ...direccion(2, 'tope', xDe((suyo?.caben ?? 0) - 1) + PASO / 2, 2.9),
    ...(guardada
      ? [
          casilla(estado, {
            ...{
              id: 'guardada',
              pieza: 'vector/inicio',
              x: xDelObjeto(1),
              renglon: DEL_VIEJO,
              material: 'cobre',
            },
            dice: 'p',
          }),
          ...cordel(estado, 'guardada', 'vector/inicio', {
            ...{
              de: [xDelObjeto(1), DEL_VIEJO, 'de-detras'],
              a: [xDe(0), DEL_VIEJO, 'de-detras'],
              arco: 1.4,
            },
          }),
        ]
      : []),
  ];
}

/* ---- La lista ---- */

/** Donde siguen los que no se dibujan. */
const RESTO = { x: xDe(CABEN - 1) + 1.1, ancho: 6 } as const;
/** El sitio de un nodo: la columna de su cabecera y su renglón. El que entra cae entre el segundo y el tercero. */
const sitioDe = (cual: Cual): { readonly columna: number; readonly renglon: Renglon } =>
  cual === 'nuevo'
    ? { columna: 1.5 * DEL_NODO - 1, renglon: DEL_NUEVO }
    : { columna: Number(cual) * DEL_NODO - 1, renglon: DE_LA_LISTA };
const xDelNodo = (cual: Cual, casilla: number): number => xDe(sitioDe(cual).columna + casilla);

/**
 * Los de ir salen por detrás de los números y llegan al principio del nodo. Los de volver van por delante y llegan a su
 * última casilla. El que entra está delante de los demás, así que con él todos pasan por la calle que queda en medio.
 */
const bordeDe = (de: Destino, a: Destino, vuelve: boolean): Lugar[2] =>
  de !== 'nuevo' && (vuelve || a === 'nuevo') ? 'de-delante' : 'de-detras';
function llegada(de: Destino, a: Destino, vuelve: boolean): Lugar {
  const borde = bordeDe(a, de, vuelve);
  if (a === 'los-demas') return [RESTO.x, DE_LA_LISTA, borde];
  if (a === 'centinela') return [xDelObjeto(2) + CASILLA.ancho / 2 - (vuelve ? 0 : 0.35), DE_LA_LISTA, borde];
  // Al que entra se le llega por el lado de los demás, y en un teléfono el cordel le pisaría el número si fuera al centro.
  const alNumero = xDelNodo(a, 3) + (a === 'nuevo' ? 0.62 : 0);
  return [vuelve ? alNumero : xDelNodo(a, 1) - 0.5, sitioDe(a).renglon, borde];
}

function elNodo(estado: Estado, cual: Cual, { dice, siguiente, anterior }: Nodo): readonly Solido[] {
  const { renglon } = sitioDe(cual);
  const x = (que: number): number => xDelNodo(cual, que);
  const suelta = (id: string, pieza: string, que: number, mas: Partial<Casilla> = {}): Solido =>
    casilla(estado, {
      ...{ id: `${id}-${cual}`, pieza, x: x(que), renglon },
      ...mas,
      mas: { ejemplar: cual, ...mas.mas },
    });
  const lejos = (a: Destino, corto: number): number => (a === 'centinela' ? 2.2 : corto);
  return [
    ...(cual === 'nuevo' ? [tabla('nodo-nuevo/tabla', 'nodo', [x(0) - 1, x(3) + 1], renglon, SIN_TIRA)] : []),
    suelta('cabecera', 'cabecera', 0, { material: 'resina', mas: { ejemplar: `nodo-${cual}` } }),
    // El nodo son las tres que van detrás de su cabecera.
    caja(
      `nodo-${cual}`,
      'nodo',
      en(renglon, x(2), 0, TABLA),
      [3 * PASO - 0.04, 0.14, CASILLA.fondo + 0.34],
      'plastico',
      { giro, ejemplar: cual, luz: luzDe(estado, `nodo-${cual}`) },
    ),
    suelta('siguiente', 'nodo/siguiente', 1, { material: 'cobre' }),
    suelta('anterior', 'nodo/anterior', 2, { material: 'cobre', mas: { tono: 0.5 } }),
    suelta('guardado', 'nodo/numero', 3, { dice: String(dice) }),
    ...cordel(estado, `siguiente-${cual}`, 'nodo/siguiente', {
      de: [x(1), renglon, bordeDe(cual, siguiente, false)],
      a: llegada(cual, siguiente, false),
      ...{ arco: lejos(siguiente, [cual, siguiente].includes('nuevo') ? 0.3 : 1), ejemplar: cual },
    }),
    ...cordel(estado, `anterior-${cual}`, 'nodo/anterior', {
      de: [x(2), renglon, bordeDe(cual, anterior, true)],
      a: llegada(cual, anterior, true),
      ...{ arco: 0.35, vuelve: true, ejemplar: cual },
    }),
  ];
}

/** Delante del nodo al que ha llegado quien los cuenta, por qué posición va. Por ahí no pasa ningún cordel. */
function laCuenta(estado: Estado): readonly Solido[] {
  const { cuenta } = estado.lista;
  if (cuenta === null) return [];
  return [
    dePie('cuenta', cuenta.pieza, [xDelNodo(cuenta.en, 2), 0, 8.6], [6.4, 1.9, 0.3], 'oro', {
      ...{ renglones: [`posición ${cuenta.en}`], cuerpo: 1.35, letra: 'interfaz', echada: 34 },
      luz: luzDe(estado, 'cuenta'),
    }),
  ];
}

const CUALES = ['0', '1', '2', '3', 'nuevo'] as const satisfies readonly Cual[];

function laLista(estado: Estado): readonly Solido[] {
  const { nodos, primero, ultimo, cuantos, losDemas } = estado.lista;
  const renglon = DE_LA_LISTA;
  /** Si está vacía, el centinela se apunta a sí mismo: el cordel sale de su casilla y vuelve al borde del objeto. */
  const direccion = (que: 'primero' | 'ultimo', cual: number, a: Destino, arco: number): readonly Solido[] =>
    cordel(estado, que, `lista/${que}`, {
      ...{ de: [xDelObjeto(cual), renglon, 'de-detras'], arco, luzMinima: 0.1 },
      a: a === 'centinela' ? [IZQUIERDA + 0.35, renglon, 'de-detras'] : llegada('centinela', a, false),
    });
  return [
    tabla('objeto-lista', 'lista', DEL_OBJETO, renglon),
    elLetrero('lista', renglon),
    ...['primero', 'ultimo'].map((que, cual) =>
      casilla(estado, {
        ...{ id: `lista-${que}`, pieza: `lista/${que}`, x: xDelObjeto(cual), renglon, material: 'cobre' },
      }),
    ),
    casilla(estado, {
      ...{ id: 'lista-cuantos', pieza: 'lista/cuantos', x: xDelObjeto(2), renglon, dice: String(cuantos) },
    }),
    tabla('memoria-de-la-lista', 'nodo', [xDe(-1) - PASO * 0.62, RESTO.x + RESTO.ancho], renglon),
    ...[
      { id: 'linea-de-la-lista-0', de: [0, LINEA - 1], dice: 'una línea, dos nodos' } as const,
      { id: 'linea-de-la-lista-1', de: [LINEA, 2 * LINEA - 1], dice: 'otra línea' } as const,
    ].flatMap((una) => (losDemas ? [linea(estado, { ...una, pieza: null, renglon })] : [])),
    ...CUALES.flatMap((cual) => {
      const nodo = nodos[cual];
      return nodo === undefined ? [] : elNodo(estado, cual, nodo);
    }),
    ...laCuenta(estado),
    ...(losDemas
      ? [
          caja(
            'los-demas',
            'nodo',
            en(renglon, RESTO.x + RESTO.ancho / 2 + 0.1, 0, TABLA),
            [RESTO.ancho - 0.7, 0.12, CASILLA.fondo],
            'papel',
            {
              giro,
              impresos: [letra('y 5 más', LETRA.resto, [0, 0], { letra: 'interfaz' })],
            },
          ),
        ]
      : []),
    ...direccion('primero', 0, primero, 1.3),
    ...direccion('ultimo', 1, ultimo, ultimo === 'los-demas' ? 3.4 : 1.9),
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
