/**
 * La memoria del proceso, que es una para los tres, encima de su escalón. Detrás van las instrucciones y las variables
 * globales. Delante, la pila de cada hilo, con la página prohibida en la que acaba y el bloque de lo que es solo suyo.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Impreso, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  cilindro,
  codigo,
  ENCIMA,
  ESCALON,
  esfera,
  JUNTO,
  paraQueQuepa,
  rotulo,
  siEsta,
} from '../lam-anatomia-de-un-proceso/solidos.ts';
import { PROGRAMAS } from './casos.ts';
import type { Estado, Hilo, Quien } from './casos.ts';
import {
  COLUMNAS,
  DE_UNA_FUNCION,
  DELANTE,
  DETRAS,
  enLaPila,
  FUNCIONES,
  GLOBAL,
  HOJA,
  MEMORIA,
  NOMBRE_DE_LA_PILA,
  PUNTERO,
  QUIENES,
  zDelRenglon,
} from './planos.ts';

const PEGADO = { aparte: JUNTO, turno: 0.4 } as const;
const DENTRO = { aparte: ENCIMA, turno: 0.3 } as const;

/** Lo de B se señala entero, porque es lo mismo que ya se ha contado de A. Lo de `main`, igual. */
export const DE_QUE_PIEZA = {
  a: { pila: 'memoria/pila-a', guarda: 'memoria/guarda-a', propio: 'memoria/propio-a' },
  b: { pila: 'memoria/pila-b', guarda: 'memoria/pila-b', propio: 'memoria/pila-b' },
  main: { pila: 'memoria/pila-main', guarda: 'memoria/pila-main', propio: 'memoria/pila-main' },
} as const satisfies Readonly<Record<Quien, Readonly<Record<'pila' | 'guarda' | 'propio', string>>>>;

/* ---- El programa ---- */

const DE_CODIGO = 1.15;
/** Empieza en el borde de la izquierda de la tarjeta, un poco más adentro cuanto menos importe. */
const alMargen = (texto: string, cuerpo: number, sangria: number, z: number): Impreso => {
  const cabe = 4.1;
  const suyo = paraQueQuepa(texto, cabe, cuerpo);
  const ancho = (cabe * suyo) / paraQueQuepa(texto, cabe, Number.POSITIVE_INFINITY);
  return codigo(texto, suyo, [-DE_UNA_FUNCION / 2 + sangria + ancho / 2, z]);
};

function lasFunciones({ programa, memoria }: Estado): readonly Solido[] {
  return PROGRAMAS[programa].map(({ nombre, renglones }, i) =>
    siEsta(
      memoria && nombre !== '',
      caja(
        `funcion-${String(i)}`,
        'memoria/instrucciones',
        [FUNCIONES[i] ?? 0, ESCALON, DETRAS.z],
        [DE_UNA_FUNCION, 0.5, DETRAS.fondo],
        'papel',
        {
          ...PEGADO,
          tono: 0.3,
          impresos: [
            alMargen(nombre, 1.35, 0.4, zDelRenglon(0)),
            ...renglones.map((texto, cual) => alMargen(texto, DE_CODIGO, 0.9, zDelRenglon(cual + 1))),
          ],
        },
      ),
    ),
  );
}

/** Por qué renglón va un hilo: en cuál de las dos funciones y en qué línea. Ninguno, si está en otra parte del programa. */
export function suRenglon(programa: Estado['programa'], { marcos, siguiente }: Hilo) {
  const funciones = PROGRAMAS[programa].map(({ nombre, renglones }, cual) => {
    const lineas: readonly string[] = [nombre, ...renglones];
    // Quien se llama a sí mismo tiene un renglón con el nombre de la función: es ese, y no el de arriba.
    return { cual, nombre, linea: lineas.lastIndexOf(siguiente) };
  });
  const con = funciones.filter(({ linea }) => linea >= 0);
  // Puede haber el mismo renglón en las dos. Es el de la función en la que está.
  return con.find(({ nombre }) => nombre === marcos[0]?.nombre) ?? con[0] ?? null;
}

/** Una ficha de cobre por hilo, al lado de lo que va a hacer. La de `main` no lleva letra. */
const DE_CADA_UNO = { a: 1.8, b: 3.05, main: 3.05 } as const;
function lasMarcas(estado: Estado): readonly Solido[] {
  return QUIENES.map((quien) => {
    const hilo = estado[quien];
    const donde = suRenglon(estado.programa, hilo);
    const en: V3 = [
      (FUNCIONES[donde?.cual ?? 0] ?? 0) + DE_CADA_UNO[quien],
      ESCALON + 0.5,
      DETRAS.z + zDelRenglon(donde?.linea ?? 1),
    ];
    return siEsta(
      estado.memoria && donde !== null && hilo.registros !== 'nada',
      cilindro(`marca-${quien}`, 'memoria/instrucciones', en, [1.15, 0.3, 1.15], 'cobre', {
        ...DENTRO,
        impresos: hilo.nombre === 'main' ? [] : [codigo(hilo.nombre, 1.05, [0, 0], 'claro')],
      }),
    );
  });
}

/* ---- Las variables globales ---- */

/** El valor va en una placa del color de lo que se copia, y el mismo color lleva `eax` cuando lo tiene de aquí. */
const VALOR = { ancho: 9, fondo: 3.2, dz: 0.95 } as const;
export const DELANTE_DEL_VALOR = DETRAS.z + VALOR.dz + VALOR.fondo / 2;
function laGlobal({ global, memoria }: Estado): readonly Solido[] {
  const { nombre, valor } = global ?? { nombre: '', valor: '' };
  const esta = memoria && global !== null;
  return [
    siEsta(
      esta,
      caja(
        'global',
        'memoria/contador',
        [GLOBAL.x, ESCALON, DETRAS.z],
        [GLOBAL.ancho, 0.4, DETRAS.fondo],
        'carton',
        { ...PEGADO, tono: 0.3, impresos: [codigo(nombre, 1.5, [0, -1.85])] },
      ),
    ),
    siEsta(
      esta,
      caja(
        'valor',
        'memoria/contador',
        [GLOBAL.x, ESCALON + 0.4, DETRAS.z + VALOR.dz],
        [VALOR.ancho, 0.35, VALOR.fondo],
        'dato',
        {
          ...PEGADO,
          luz: 0.5,
          impresos: [codigo(valor, paraQueQuepa(valor, VALOR.ancho - 1, 2.8), [0, 0], 'claro')],
        },
      ),
    ),
  ];
}

const elPuntero = ({ puntero, memoria }: Estado): Solido =>
  siEsta(
    memoria && puntero,
    caja(
      'puntero',
      'memoria/pila-a',
      [PUNTERO.x, ESCALON, DETRAS.z],
      [PUNTERO.ancho - 0.4, 0.5, DETRAS.fondo],
      'papel',
      { ...PEGADO, tono: 0.35, impresos: [codigo('p', 1.9, [0, -1.3]), codigo('&i', 1.5, [0, 1.2])] },
    ),
  );

/* ---- Lo de cada hilo ---- */

/** Lo que lleva escrito una llamada a medias. Si la tapa la siguiente, solo en la parte que asoma. */
function deLaHoja(hilo: Hilo, cual: number): readonly Impreso[] {
  const marco = hilo.marcos[cual];
  if (marco === undefined) return [];
  const tapada = cual < hilo.marcos.length - 1;
  const [cabe, dx] = tapada
    ? [HOJA.asoma - 0.35, (HOJA.ancho - HOJA.asoma) / 2 + 0.08]
    : [HOJA.ancho - 0.3, 0];
  const texto = (que: string, z: number, mayor: number): Impreso =>
    codigo(que, paraQueQuepa(que, cabe, mayor), [dx, z]);
  const [nombre, vale] = marco.guarda ?? ['', ''];
  return [
    texto(marco.nombre, -1.75, 1.15),
    ...(nombre === '' ? [] : [texto(nombre, -0.4, 1.1), texto(vale, 0.95, 1.7)]),
  ];
}

/** Las llamadas que caben cuando la pila está llena, extendidas como una baraja. */
const LLENA = { hojas: 13, asoma: 0.27, sube: 0.07 } as const;
/** La esquina de la última, que es la que tropieza. */
const laUltima = (quien: Quien): V3 => {
  const [x, y, z] = enLaPila(quien, 0);
  return [x - (LLENA.hojas - 1) * LLENA.asoma, y + (LLENA.hojas - 1) * LLENA.sube, z];
};
/** Dónde acaba, de alto, la última hoja de la pila de alguien: ahí señala su cima. */
export const cimaDeLaPila = (quien: Quien, { marcos, llena }: Hilo): V3 =>
  llena ? laUltima(quien) : enLaPila(quien, Math.max(0, marcos.length - 1));

function laPila(estado: Estado, quien: Quien): readonly Solido[] {
  const hilo = estado[quien];
  const {
    x,
    pila: [dx, ancho],
  } = COLUMNAS[quien];
  const pieza = DE_QUE_PIEZA[quien].pila;
  const esta = estado.memoria && hilo.tiene.pila;
  const [ultimaX, ultimaY, ultimaZ] = laUltima(quien);
  const nombre = hilo.marcos[0]?.nombre ?? '';
  return [
    siEsta(
      esta,
      caja(`pila-${quien}`, pieza, [x + dx, ESCALON, DELANTE.z], [ancho, 0.2, DELANTE.fondo], 'carton', {
        ...PEGADO,
        tono: 0.4,
        impresos: [
          rotulo(`pila de ${hilo.nombre}`, 1.15, [
            quien === 'main' ? 0 : -0.75,
            NOMBRE_DE_LA_PILA - DELANTE.z,
          ]),
        ],
      }),
    ),
    ...[0, 1, 2].map((cual) =>
      siEsta(
        esta && !hilo.llena && cual < hilo.marcos.length,
        caja(
          `llamada-${String(cual)}-${quien}`,
          pieza,
          enLaPila(quien, cual),
          [HOJA.ancho, 0.22, HOJA.fondo],
          'papel',
          { ...PEGADO, tono: 0.3 - cual * 0.15, impresos: deLaHoja(hilo, cual) },
        ),
        cual > 0 ? enLaPila(quien, cual - 1) : undefined,
      ),
    ),
    ...(quien === 'a'
      ? [
          siEsta(esta && hilo.llena, {
            ...caja('llena', pieza, enLaPila(quien, 0), [HOJA.ancho, 0.06, HOJA.fondo], 'papel', PEGADO),
            copias: { cuantas: [LLENA.hojas - 1, 1, 1], paso: [-LLENA.asoma, LLENA.sube, 0] },
          }),
          siEsta(
            esta && hilo.llena,
            caja('la-ultima', pieza, [ultimaX, ultimaY, ultimaZ], [HOJA.ancho, 0.2, HOJA.fondo], 'papel', {
              ...PEGADO,
              tono: 0.2,
              impresos: [codigo(nombre, paraQueQuepa(nombre, HOJA.ancho - 0.3, 1.15), [0, -1.75])],
            }),
          ),
        ]
      : []),
  ];
}

const ALTO_DE_LA_GUARDA = 1.1;
function laGuarda(estado: Estado, quien: Quien): readonly Solido[] {
  const { x, guarda } = COLUMNAS[quien];
  if (guarda === null) return [];
  const [dx, ancho] = guarda;
  return [
    siEsta(
      estado.memoria && estado[quien].tiene.guarda,
      caja(
        `guarda-${quien}`,
        DE_QUE_PIEZA[quien].guarda,
        [x + dx, ESCALON, DELANTE.z],
        [ancho, ALTO_DE_LA_GUARDA, DELANTE.fondo],
        'laca',
        PEGADO,
      ),
    ),
  ];
}

/** Lo que hay en el bloque propio: la casilla que mira quien espera al hilo y su `errno`. */
function loPropio(estado: Estado, quien: Quien): Solido {
  const {
    x,
    propio: [dx, ancho],
  } = COLUMNAS[quien];
  const { tiene, vivo, errno } = estado[quien];
  const dato = (nombre: string, vale: string, z: number): readonly Impreso[] =>
    vale === '' ? [] : [codigo(nombre, 1.05, [0, z]), codigo(vale, 1.7, [0, z + 1.35])];
  return siEsta(
    estado.memoria && tiene.propio,
    caja(
      `propio-${quien}`,
      DE_QUE_PIEZA[quien].propio,
      [x + dx, ESCALON, DELANTE.z],
      [ancho, 0.4, DELANTE.fondo],
      'papel',
      { ...PEGADO, tono: -0.15, impresos: [...dato('vivo', vivo, -2.65), ...dato('errno', errno, 0.75)] },
    ),
  );
}

/* ---- Lo que se sale de su sitio ---- */

/** El vector de `grande`, que va por encima de la página prohibida y de lo de B. Es de vidrio, y se ve lo que tapa. */
const EL_VECTOR = { desde: -14.2, alto: ESCALON + ALTO_DE_LA_GUARDA + 0.1, grueso: 0.2 } as const;
function elSalto({ vector, memoria }: Estado): readonly Solido[] {
  const [hasta] = laUltima('a');
  const esta = memoria && vector !== 'no-hay';
  const donde: V3 = [hasta, EL_VECTOR.alto, HOJA.z];
  const escrito = vector === 'escrito';
  return [
    siEsta(
      esta,
      caja(
        'vector',
        'memoria/pila-a',
        [(EL_VECTOR.desde + hasta) / 2, EL_VECTOR.alto, HOJA.z],
        [hasta - EL_VECTOR.desde, EL_VECTOR.grueso, HOJA.fondo],
        'vidrio',
        DENTRO,
      ),
      donde,
    ),
    siEsta(
      esta,
      caja(
        'primera-casilla',
        escrito ? 'memoria/pila-b' : 'memoria/pila-a',
        [EL_VECTOR.desde + 1.4, EL_VECTOR.alto + EL_VECTOR.grueso, HOJA.z],
        [2.4, 0.2, HOJA.fondo - 0.4],
        'papel',
        {
          ...DENTRO,
          tono: 0.35,
          impresos: [codigo('v[0]', 1.1, [0, -1.3]), ...(escrito ? [codigo('1', 2.2, [0, 0.6])] : [])],
        },
      ),
      donde,
    ),
  ];
}

/** La llamada que ya no cabe tropieza con la página prohibida. */
function elChoque({ choca, memoria }: Estado): Solido {
  const [dx] = COLUMNAS.a.guarda;
  const donde: V3 = [COLUMNAS.a.x + dx, ESCALON + ALTO_DE_LA_GUARDA, HOJA.z];
  return siEsta(
    memoria && choca,
    esfera('choque', 'memoria/guarda-a', donde, [1.1, 1.1, 1.1], 'dato', { ...DENTRO, luz: 0.9 }),
  );
}

/* ---- El conjunto ---- */

const DEL_ESCALON = { tono: -0.1 } as const;
const elEscalon = ({ memoria }: Estado): Solido =>
  caja('escalon', 'memoria', [0, 0, MEMORIA.z], [30.6, ESCALON, MEMORIA.fondo], 'carton', {
    ...DEL_ESCALON,
    turno: 0,
    impresos: memoria ? [] : [rotulo('sin memoria', 1.8, [0, 0])],
  });
/** El nombre sube con lo que tiene a los lados, para que no se lo tapen. En su sitio se pone el puntero cuando lo hay. */
const elNombre = ({ memoria, puntero }: Estado): Solido =>
  siEsta(
    memoria && !puntero,
    caja(
      'nombre-de-la-memoria',
      'memoria',
      [PUNTERO.x, ESCALON, DETRAS.z],
      [PUNTERO.ancho + 0.2, 0.05, DETRAS.fondo],
      'carton',
      { ...PEGADO, ...DEL_ESCALON, impresos: [rotulo('memoria', 1.15, [0, 0])] },
    ),
  );

export const laMemoria = (estado: Estado): readonly Solido[] => [
  elEscalon(estado),
  elNombre(estado),
  ...lasFunciones(estado),
  ...lasMarcas(estado),
  ...laGlobal(estado),
  elPuntero(estado),
  ...QUIENES.flatMap((quien) => [
    ...laPila(estado, quien),
    ...laGuarda(estado, quien),
    loPropio(estado, quien),
  ]),
  ...elSalto(estado),
  elChoque(estado),
];
