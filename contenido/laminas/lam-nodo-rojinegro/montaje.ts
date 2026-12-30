/**
 * Un nodo abierto, con sus 48 bytes en seis filas de ocho, y dos árboles con las mismas nueve claves. El de atrás es el
 * rojinegro: un armazón de alambre con fichas negras y rojas. El de delante es el 2-3-4, con sus claves en bandejas de una
 * o de tres. Al despiezarlo, cada ficha cae en su bandeja, y las rojas acaban en la misma que la negra de la que cuelgan.
 *
 * El nodo abierto es el de la clave 6, y en cada puntero pone a qué clave lleva. Cambia con el árbol: al girar se ve qué
 * se ha escrito en él.
 */
import { atril, caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { anchoDe, nodosDe, REPOSO } from './casos.ts';
import type { Ancho, Estado, Nodo } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/* ---- Las medidas ---- */

const FICHA = { ancho: 2, alto: 0.45 } as const;
/**
 * Lo que mide la letra: casi lo que cabe, para que en un teléfono se lean todas las claves y no solo las de delante. La que
 * entra en el árbol va sola en su cartel, y tiene que leerse también desde donde se ve la lámina entera.
 */
const LETRA = {
  clave: 1.75,
  dosCifras: 1.5,
  laQueEntra: 1.85,
  cartel: 1.22,
  fila: 1.45,
  byte: 1.42,
} as const;
const cuerpoDe = (clave: number, deUna: number = LETRA.clave): number =>
  clave < 10 ? deUna : LETRA.dosCifras;
const laClave = (clave: number, tinta: 'tinta' | 'claro' = 'tinta') =>
  letra(String(clave), cuerpoDe(clave), [0, 0], { tinta });
/** Lo que hay de una clave a la siguiente en el armazón, y en medio de qué va todo él. */
const ENTRE = 2.9;
const CENTRO = 7.4;
const xDe = (clave: number): number => CENTRO + (clave - 5) * ENTRE;

const TABLA = 0.35;
const { giro, punto } = atril([0, 0, 7.4]);
/** Las puntas del armazón. La de atrás es la raíz, que es también la más alta. */
const ATRAS = { y: 6.7, z: -7 } as const;
const DELANTE = { y: 3.4, z: -1.4 } as const;
/** El árbol tiene cuatro pisos, y mientras se mete una clave puede tener cinco. */
const PISOS = 4;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/* ---- El rojinegro ---- */

const enElArmazon = (clave: number, piso: number): V3 => {
  const baja = piso / PISOS;
  return [xDe(clave), ATRAS.y + (DELANTE.y - ATRAS.y) * baja, ATRAS.z + (DELANTE.z - ATRAS.z) * baja];
};

/** Las que forman el nodo de arriba del 2-3-4, las que están solas en el suyo y las de un nodo lleno son tres piezas. */
function piezaDe(clave: number, { claves, huecos }: Ancho): string {
  if (claves.includes(clave)) return 'arbol/raiz';
  const suyo = huecos.find((uno) => uno?.claves.includes(clave) === true);
  return (suyo?.claves.length ?? 0) > 2 ? 'arbol/llena' : 'arbol/suelta';
}

/**
 * El alambre del que cuelga cada clave. Los de las rojas son más gruesos, porque las unen a su padre en un solo nodo ancho,
 * y así se las conoce también donde no hay color, como en el grabado.
 */
const ALAMBRE = {
  negra: { material: 'aluminio', radio: 0.09 },
  roja: { material: 'cobre', radio: 0.2 },
} as const;

/** Un aro por clave, y un alambre a su padre. Todo cuelga de la raíz, que está en lo alto de un mástil. */
function elArmazon(estado: Estado): readonly Solido[] {
  const ancho = anchoDe(estado.arbol);
  const nodos = nodosDe(estado.arbol);
  const aro = (clave: number, piso: number, pieza: string): Solido => {
    const [x, y, z] = enElArmazon(clave, piso);
    return {
      // Mate, para que se vea igual de gris en los de delante que en los de atrás.
      ...{ id: `aro-${String(clave)}`, pieza, forma: 'cilindro', material: 'papel', tono: -0.35 },
      ...{ en: [x, y - 0.12, z - 0.08], giro },
      mide: [FICHA.ancho + 0.3, 0.14, FICHA.ancho + 0.3],
    };
  };
  const [mx, my, mz] = enElArmazon(estado.arbol.clave, 0);
  return [
    {
      ...{ id: 'mastil', pieza: 'arbol', forma: 'cilindro', material: 'aluminio' },
      ...{ en: [mx, 0, mz - 0.7], mide: [0.35, my - 0.1, 0.35] },
    },
    ...nodos.flatMap(({ clave, piso, padre, color }): readonly Solido[] => {
      const [x, y, z] = enElArmazon(clave, piso);
      const id = `alambre-${String(clave)}`;
      const deArriba = padre === null ? null : enElArmazon(padre, piso - 1);
      const pieza = piezaDe(clave, ancho);
      return [
        aro(clave, piso, pieza),
        ...(deArriba === null
          ? []
          : [
              {
                ...{ id, pieza, forma: 'hilo', ...ALAMBRE[color], luz: luzDe(estado, id) },
                // Por debajo de los aros: también el grueso, que si no se asomaría por los que se quedan sin ficha.
                ...{
                  en: [deArriba[0], deArriba[1] - 0.26, deArriba[2] - 0.18],
                  hasta: [x, y - 0.26, z - 0.18],
                },
              } satisfies Solido,
            ]),
      ];
    }),
    ...laMarca(estado, nodos, aro),
  ];
}

/**
 * Lo que va de nodo en nodo se pone detrás de cada uno o, si no le cuelga nada, delante, para no caer encima de sus vecinos.
 * En un hueco, dentro de su aro, donde iría la clave.
 */
function laMarca(
  { marca, arbol }: Estado,
  nodos: readonly Nodo[],
  aro: (clave: number, piso: number, pieza: string) => Solido,
): readonly Solido[] {
  if (marca === null) return [];
  const { dice, clave } = marca;
  const nodo = nodos.find((uno) => uno.clave === clave);
  const [x, y, z] = enElArmazon(clave, nodo?.piso ?? marca.piso ?? PISOS);
  const esHoja = nodo?.izquierda === null && nodo.derecha === null;
  const delante = nodo === undefined ? 0 : esHoja ? 1 : -1;
  const pieza = nodo === undefined ? 'arbol/suelta' : piezaDe(clave, anchoDe(arbol));
  return [
    ...(nodo === undefined ? [aro(clave, marca.piso ?? PISOS, pieza)] : []),
    tarjeta(
      'marca',
      pieza,
      [x, y - delante * 1.05, z + delante * 1.75],
      {
        renglones: [dice],
        cuerpo: dice === String(clave) ? cuerpoDe(clave, LETRA.laQueEntra) : LETRA.cartel,
        letra: 'interfaz',
        grosor: 0.2,
      },
      { giro, luz: 1 },
    ),
  ];
}

/* ---- El 2-3-4 ---- */

const CASILLA = { paso: 2.2, ancho: 2.1, alto: 0.3, fondo: 2.1 } as const;
/** Lo que asoma la bandeja, a los dos lados juntos. Con menos, la ficha que se pone encima se saldría de ella a la vista. */
const BORDE = 1;
interface Bandeja {
  readonly id: string;
  readonly claves: readonly number[];
  readonly pieza: string;
  readonly x: number;
  readonly sube: number;
}
const DE_ARRIBA = { x: CENTRO, sube: 5.5 } as const;
const HOJAS = 1.45;

/** Arriba, la raíz con sus rojas. Debajo, una bandeja por cada hueco entre sus claves, aunque esté vacía. */
function lasBandejas({ arbol }: Estado): readonly Bandeja[] {
  const { claves, huecos } = anchoDe(arbol);
  return [
    { id: 'arriba', claves, pieza: 'ancho/arriba', ...DE_ARRIBA },
    ...huecos.map((hoja, lugar): Bandeja => {
      const suyas = hoja?.claves ?? [];
      // Una que se queda vacía está donde estaba la clave que se ha ido.
      const [primera = (claves[lugar] ?? 10) - 1, ultima = primera] = [suyas[0], suyas.at(-1)];
      return {
        // La que gana una clave por la derecha es la misma bandeja que antes.
        id: String(Math.min(9, ultima)),
        ...{ claves: suyas, pieza: 'ancho/hojas', sube: HOJAS },
        x: suyas.length === 0 ? xDe(primera) : suyas.reduce((suma, una) => suma + xDe(una), 0) / suyas.length,
      };
    }),
  ];
}

const enLaBandeja = ({ claves, x, sube }: Bandeja, clave: number, encima: number): V3 => {
  const lugar = claves.indexOf(clave);
  return punto(x + (lugar - (claves.length - 1) / 2) * CASILLA.paso, sube, TABLA + encima);
};

function elAncho(estado: Estado): readonly Solido[] {
  const bandejas = lasBandejas(estado);
  const [arriba, ...hojas] = bandejas;
  return [
    ...bandejas.flatMap((bandeja): readonly Solido[] => {
      const { id, claves, pieza, x, sube } = bandeja;
      return [
        caja(
          `bandeja-${id}`,
          pieza,
          punto(x, sube),
          [Math.max(1, claves.length) * CASILLA.paso + BORDE, TABLA, CASILLA.fondo + 0.55],
          'carton',
          {
            ...{ giro, luz: luzDe(estado, `bandeja-${id}`) },
            impresos: claves.length > 0 ? [] : [letra('vacía', 1.3, [0, 0], { letra: 'interfaz' })],
          },
        ),
        ...claves.map((clave) =>
          caja(
            `casilla-${String(clave)}`,
            pieza,
            enLaBandeja(bandeja, clave, 0),
            [CASILLA.ancho, CASILLA.alto, CASILLA.fondo],
            'papel',
            {
              giro,
              luz: luzDe(estado, `casilla-${String(clave)}`),
              // Con su ficha encima, el número se lee en ella.
              impresos: estado.movidas[clave] === 'bandeja' ? [] : [laClave(clave)],
            },
          ),
        ),
      ];
    }),
    // De tres claves salen cuatro caminos: uno por cada hueco entre ellas y los dos de las puntas.
    ...hojas.flatMap(({ id, x }, lugar) =>
      flecha(
        `camino-${id}`,
        'ancho',
        punto(
          DE_ARRIBA.x + (lugar - (arriba?.claves.length ?? 0) / 2) * CASILLA.paso,
          DE_ARRIBA.sube - CASILLA.fondo / 2 - 0.1,
          0.25,
        ),
        punto(x, HOJAS + CASILLA.fondo / 2 + 0.35, 0.3),
        { arco: 0.15, radio: 0.09, material: 'aluminio' },
        { luz: 0 },
      ),
    ),
  ];
}

/** Las fichas. Una que se mueve es la misma en todos los pasos, y va de un sitio a otro. */
function lasFichas(estado: Estado): readonly Solido[] {
  const bandejas = lasBandejas(estado);
  const ancho = anchoDe(estado.arbol);
  return nodosDe(estado.arbol).map(({ clave, color, piso, padre }): Solido => {
    const suya = bandejas.find(({ claves }) => claves.includes(clave));
    const donde = estado.movidas[clave];
    const id = `ficha-${String(clave)}`;
    const enElla = suya === undefined ? enElArmazon(clave, piso) : enLaBandeja(suya, clave, CASILLA.alto);
    let sitio = enElArmazon(clave, piso);
    if (donde === 'bandeja') sitio = enElla;
    if (donde === 'con-su-padre' && padre !== null) {
      const [x, y, z] = enElArmazon(padre, piso - 1);
      sitio = [x + Math.sign(clave - padre) * (FICHA.ancho + 0.25), y, z];
    }
    return {
      ...{ id, pieza: piezaDe(clave, ancho), forma: 'cilindro', en: sitio, giro },
      material: color === 'negra' ? 'resina' : 'cobre',
      ...(color === 'roja' && { tono: -0.25 }),
      mide: [FICHA.ancho, FICHA.alto, FICHA.ancho],
      impresos: [laClave(clave, color === 'negra' ? 'claro' : 'tinta')],
      luz: luzDe(estado, id),
      // Al despiezarlo, cada una cae en su bandeja.
      aparte: [enElla[0] - sitio[0], enElla[1] - sitio[1], enElla[2] - sitio[2]],
      turno: piso / (PISOS + 1),
    };
  });
}

/* ---- El nodo de la 6, abierto ---- */

const FILA = { ancho: 9.6, fondo: 1.5, paso: 1.62, alto: 0.45 } as const;
const DEL_NODO = -14.6;
interface Fila {
  readonly id: string;
  readonly pieza: string;
  readonly dice: string;
  readonly vale: string;
  readonly material: Solido['material'];
}
const ABIERTO = 6;
/** Hasta que se cuelga del árbol, en sus punteros no hay nada escrito. */
const aCual = (nodo: Nodo | undefined, clave: number | null | undefined): string => {
  if (nodo === undefined) return '';
  return typeof clave === 'number' ? `a la ${String(clave)}` : 'nulo';
};
const filasDe = (nodo: Nodo | undefined): readonly Fila[] => {
  const puntero = (id: string, clave: number | null | undefined): Fila => ({
    ...{ id, pieza: `nodo/${id}`, dice: id, vale: aCual(nodo, clave), material: 'aluminio' },
  });
  return [
    puntero('padre', nodo?.padre),
    puntero('izquierdo', nodo?.izquierda),
    puntero('derecho', nodo?.derecha),
    { id: 'clave', pieza: 'nodo/pareja', dice: 'clave', vale: String(ABIERTO), material: 'papel' },
    { id: 'valor', pieza: 'nodo/pareja', dice: 'valor', vale: '', material: 'papel' },
  ];
};
const CUANTAS = 5;
/** La fila 0 es la de más arriba, y es la del color. */
const subeDe = (fila: number): number => 0.95 + (CUANTAS - fila) * FILA.paso;
const LARGO = subeDe(0) + FILA.fondo / 2 + 0.25;

function elNodo(estado: Estado): readonly Solido[] {
  const rotulo = (texto: string, x: number) => letra(texto, LETRA.fila, [x, 0], { letra: 'interfaz' });
  const media = FILA.ancho / 2;
  const suyo = nodosDe(estado.sinEscribir ?? estado.arbol).find(({ clave }) => clave === ABIERTO);
  const filas = filasDe(suyo);
  const color = suyo?.color === 'negra' ? 1 : 0;
  /** Al despiezarlo, la pareja se separa de lo que hace falta para el árbol. */
  const alApartar = (pieza: string): V3 => (pieza === 'nodo/pareja' ? [0, 0, 1.5] : [0, 0.9, 0]);
  return [
    caja(
      'tabla-del-nodo',
      'nodo',
      punto(DEL_NODO - 0.8, LARGO / 2),
      [FILA.ancho + 2.1, TABLA, LARGO],
      'carton',
      { giro },
    ),
    // El byte en el que empieza cada fila va con ella.
    ...['nodo/color', ...filas.map(({ pieza }) => pieza)].map((pieza, fila) =>
      caja(
        `byte-${String(fila * 8)}`,
        pieza,
        punto(DEL_NODO - media - 0.85, subeDe(fila), TABLA),
        [1.55, 0.12, FILA.fondo],
        'papel',
        { giro, impresos: [letra(String(fila * 8), LETRA.byte)], aparte: alApartar(pieza) },
      ),
    ),
    caja(
      'fila-color',
      'nodo/color',
      punto(DEL_NODO - media / 2, subeDe(0), TABLA),
      [media - 0.1, FILA.alto, FILA.fondo],
      color === 1 ? 'resina' : 'cobre',
      {
        ...{ giro, luz: luzDe(estado, 'fila-color'), ...(color === 0 && { tono: -0.25 }) },
        impresos: [
          letra(suyo === undefined ? 'color' : `color ${String(color)}`, LETRA.fila, [0, 0], {
            ...{ letra: 'interfaz', tinta: color === 1 ? 'claro' : 'tinta' },
          }),
        ],
        aparte: alApartar('nodo/color'),
      },
    ),
    // Los cuatro que quedan vacíos para que el puntero caiga en un múltiplo de 8.
    caja(
      'hueco',
      'nodo/color',
      punto(DEL_NODO + media / 2, subeDe(0), TABLA),
      [media - 0.1, 0.12, FILA.fondo],
      'carton',
      { giro, tono: -0.35 },
    ),
    ...filas.map(({ id, pieza, dice, vale, material }, lugar) =>
      caja(
        `fila-${id}`,
        pieza,
        punto(DEL_NODO, subeDe(lugar + 1), TABLA),
        [FILA.ancho - 0.1, FILA.alto, FILA.fondo],
        material,
        {
          giro,
          luz: luzDe(estado, `fila-${id}`),
          impresos: [rotulo(dice, id === 'valor' ? 0 : -1.9), ...(vale === '' ? [] : [rotulo(vale, 2.7)])],
          aparte: alApartar(pieza),
        },
      ),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elNodo(estado),
  ...elArmazon(estado),
  ...elAncho(estado),
  ...lasFichas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
