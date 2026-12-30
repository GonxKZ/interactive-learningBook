/**
 * Las dos matrices en su atril, con la caché en medio. Cada línea es una tira de cuatro números, y su color dice a qué
 * conjunto va. En la caché cada conjunto es una columna de huecos del mismo color. Así se ve de lejos que la columna que se
 * escribe es toda de uno, y que con una línea más por fila deja de serlo.
 *
 * Los números de la que se lee son cuadrados y los de la que se escribe, redondos, también cuando están en la caché. Qué
 * hay en cada momento y las cuentas del cartel los dice `casos.ts`.
 */
import { atril, caja, conCamara, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Copias, Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  conjuntoDe,
  FILAS,
  hasta,
  LINEAS,
  MATRICES,
  nombreDe,
  NUMEROS,
  recorrer,
  REPOSO,
  TODOS_LOS_ESTADOS,
} from './casos.ts';
import type { Estado, Linea, Manera, Matriz } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

/* ---- Las medidas ---- */

/** Los de la que se escribe son fichas redondas. Con el alto de las otras, en el papel serían casi todo tinta. */
const NUMERO = { lado: 0.58, alto: { leida: 0.4, escrita: 0.16 }, paso: 0.72 } as const;
const TIRA = NUMEROS * NUMERO.paso + 0.22;
const ENTRE_FILAS = 0.76;
const TABLERO = 0.35;
const TONO_DEL_TABLERO = -0.35;
/** Los números que se eligen juntos van sobre una placa. Sin ella, el perfil de lo elegido los rodearía uno a uno. */
const PLACA = 0.06;
/** Lo que se deja delante para el nombre, y a la izquierda y arriba para numerar las filas y las columnas. */
const NOMBRE = 2.3;
const MARGEN = 1.8;
const ENCIMA = 2.2;
const ANCHO = LINEAS * TIRA;
/** Lo que se aparta el relleno de su matriz mientras no se usa, en anchos de tira. */
const APARTADO = 0.21;
const FONDO = NOMBRE + FILAS * ENTRE_FILAS + ENCIMA;
const DE_LA_MATRIZ = MARGEN + ANCHO + (APARTADO + 1) * TIRA + 0.5;
const DE_LA_CACHE = ANCHO + 1;
const CARTEL = { ancho: ANCHO + 0.5, fondo: 3.9 } as const;
const ENTRE_TABLEROS = 0.9;

const { giro, punto } = atril([0, 0, 6.4]);
const X: Readonly<Record<Matriz, number>> = {
  leida: -(DE_LA_CACHE + DE_LA_MATRIZ) / 2 - ENTRE_TABLEROS,
  escrita: (DE_LA_CACHE + DE_LA_MATRIZ) / 2 + ENTRE_TABLEROS,
};

/** El color de cada conjunto. En el papel, donde no hay colores, se distinguen por lo oscuro que es su rayado. */
const COLORES: readonly { readonly material: Material; readonly tono?: number }[] = [
  { material: 'resina' },
  { material: 'papel' },
  { material: 'ceramica' },
  { material: 'plastico', tono: 0.5 },
];
const colorDe = (conjunto: number): { readonly material: Material; readonly tono?: number } =>
  COLORES[conjunto] ?? { material: 'papel' };

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/** El borde izquierdo de los números de una matriz. */
const izquierdaDe = (de: Matriz): number => X[de] - DE_LA_MATRIZ / 2 + MARGEN;
/** El centro de una tira en su matriz. La fila 0 es la de más arriba. */
const enSuMatriz = ({ de, fila, cual }: Linea, encima = 0): V3 =>
  punto(
    izquierdaDe(de) + TIRA * (cual + 0.5),
    NOMBRE + (FILAS - 1 - fila + 0.5) * ENTRE_FILAS,
    TABLERO + encima,
  );

/* ---- Una línea, con sus cuatro números ---- */

const ENCENDIDO = 255;

/** Los números de esa línea que se encienden sueltos. */
function luzPorNumero({ numeros }: Estado, { de, fila, cual }: Linea): Pick<Copias, 'luces'> {
  const suyos = numeros.filter(
    (uno) => uno.de === de && uno.fila === fila && Math.floor(uno.columna / NUMEROS) === cual,
  );
  if (suyos.length === 0) return {};
  const luces = new Uint8Array(NUMEROS);
  for (const { columna } of suyos) luces[columna % NUMEROS] = ENCENDIDO;
  return { luces };
}

/** Cuatro números en fila. `en` es el centro de la tira. */
function tira(
  id: string,
  pieza: string,
  linea: Linea,
  [x, y, z]: V3,
  estado: Estado,
  { encoge = 1, luz = 0, ...mas }: Mas & { readonly encoge?: number } = {},
): Solido {
  const lado = NUMERO.lado * encoge;
  return {
    ...{ id, pieza, forma: linea.de === 'leida' ? 'caja' : 'cilindro', giro },
    ...colorDe(conjuntoDe(linea, estado.manera)),
    mide: [lado, NUMERO.alto[linea.de] * encoge, lado],
    en: [x - ((NUMEROS - 1) / 2) * NUMERO.paso, y, z],
    copias: {
      ...{ cuantas: [NUMEROS, 1, 1], paso: [NUMERO.paso, 0, 0] },
      ...(luz === 0 && luzPorNumero(estado, linea)),
    },
    luz,
    ...mas,
  };
}

/* ---- Las matrices ---- */

const NOMBRES: Readonly<Record<Matriz, string>> = { leida: 'se lee', escrita: 'se escribe' };
/** Lo que se levanta del tablero en el despiece. */
const HACIA_FUERA: V3 = [0, 1.2, 0.8];

function piezaDe({ de, fila, cual }: Linea): string {
  if (de === 'leida') return fila === 0 && cual === 0 ? 'leida/linea' : 'leida';
  return cual === 0 ? 'escrita/columna' : 'escrita';
}
/** Lo que hay entre el tablero y los números de una línea. */
const debajoDe = (linea: Linea): number => (piezaDe(linea).includes('/') ? PLACA : 0);
/** Las que van sobre una placa salen con ella en el despiece. */
const conSuPlaca = (linea: Linea): Mas => (debajoDe(linea) > 0 ? { aparte: HACIA_FUERA } : {});

/**
 * Una placa debajo de esa línea y de las que tiene debajo, hasta completar `filas`. Con `vuelo` asoma más por arriba y por
 * la derecha, donde los números altos le taparían el borde.
 */
function placa(id: string, pieza: string, linea: Linea, filas: number, mas: Mas, vuelo = 0): Solido {
  const enMedio: Linea = {
    ...{ de: linea.de, cual: linea.cual + vuelo / TIRA / 2 },
    fila: linea.fila + (filas - 1 - vuelo / ENTRE_FILAS) / 2,
  };
  const mide: V3 = [TIRA - PLACA + vuelo, PLACA, filas * ENTRE_FILAS - PLACA + vuelo];
  return caja(id, pieza, enSuMatriz(enMedio), mide, 'papel', { giro, tono: TONO_DEL_TABLERO, ...mas });
}

/** Los números de las filas 0, 4, 8 y 12 a la izquierda, y los de las columnas, encima. */
const losNumerosDe = (de: Matriz): readonly Impreso[] =>
  hasta(FILAS, NUMEROS).flatMap((una) => [
    letra(String(una), 1.1, [
      izquierdaDe(de) - X[de] - MARGEN / 2,
      FONDO / 2 - NOMBRE - (FILAS - una - 0.5) * ENTRE_FILAS,
    ]),
    letra(String(una), 1.1, [
      izquierdaDe(de) - X[de] + TIRA * (una / NUMEROS) + (TIRA - NUMEROS * NUMERO.paso) / 2 + NUMERO.paso / 2,
      -FONDO / 2 + 0.95,
    ]),
  ]);

function laMatriz(estado: Estado, de: Matriz): readonly Solido[] {
  const { relleno } = estado.manera;
  const primera: Linea = { de, fila: 0, cual: 0 };
  /** Las líneas de más esperan al lado, y se arriman cuando se usan. */
  const deMas = (fila: number): Linea => ({ de, fila, cual: LINEAS + (relleno[de] > 0 ? 0 : APARTADO) });
  return [
    caja(`tablero-${de}`, de, punto(X[de], FONDO / 2), [DE_LA_MATRIZ, TABLERO, FONDO], 'papel', {
      ...{ giro, tono: TONO_DEL_TABLERO },
      impresos: [
        letra(NOMBRES[de], 1.75, [0, FONDO / 2 - NOMBRE / 2], { letra: 'interfaz' }),
        ...losNumerosDe(de),
      ],
    }),
    placa(`placa-${de}`, piezaDe(primera), primera, de === 'leida' ? 1 : FILAS, conSuPlaca(primera)),
    ...hasta(FILAS).flatMap((fila) =>
      hasta(LINEAS).map((cual) => {
        const linea: Linea = { de, fila, cual };
        const nombre = nombreDe(linea);
        return tira(`tira-${nombre}`, piezaDe(linea), linea, enSuMatriz(linea, debajoDe(linea)), estado, {
          ...{ luz: luzDe(estado, nombre), ...conSuPlaca(linea) },
        });
      }),
    ),
    placa(`placa-relleno-${de}`, 'relleno', deMas(0), FILAS, { ejemplar: de }, 0.2),
    // Si son varias por fila, una encima de otra.
    ...hasta(FILAS).map((fila): Solido => {
      const { material, tono, ...suya } = tira(
        ...([`relleno-${de}-${String(fila)}`, 'relleno', deMas(fila)] as const),
        ...([enSuMatriz(deMas(fila), PLACA), estado] as const),
        { luz: luzDe(estado, `relleno-${de}`), ejemplar: de },
      );
      return {
        ...{ ...suya, forma: 'caja', material: 'carton', tono: -0.45 },
        mide: [NUMERO.lado, NUMERO.alto.leida * Math.max(1, relleno[de]), NUMERO.lado],
      };
    }),
  ];
}

/** Cuatro listones alrededor de los números de la tesela, que en la que se escribe tiene cambiadas las filas y las columnas. */
function elRecuadro({ tesela }: Estado, de: Matriz): readonly Solido[] {
  const [fila, columna] = de === 'leida' ? [tesela.fila, tesela.columna] : [tesela.columna, tesela.fila];
  /** Por dónde se pasa entre una columna y la de antes. Entre dos líneas hay más sitio. */
  const antesDe = (cual: number): number =>
    izquierdaDe(de) +
    TIRA * Math.floor(cual / NUMEROS) +
    (cual % NUMEROS === 0 ? 0 : (TIRA - NUMEROS * NUMERO.paso) / 2 + (cual % NUMEROS) * NUMERO.paso);
  const [izquierda, derecha] = [antesDe(columna), antesDe(columna + tesela.lado)];
  const [arriba, abajo] = [FILAS - fila, FILAS - fila - tesela.lado].map((una) => NOMBRE + una * ENTRE_FILAS);
  const [x, sube] = [(izquierda + derecha) / 2, ((arriba ?? 0) + (abajo ?? 0)) / 2];
  const [ancho, fondo] = [derecha - izquierda, (arriba ?? 0) - (abajo ?? 0)];
  const grueso = 0.14;
  const liston = (cual: string, dx: number, dy: number, mide: V3): Solido =>
    caja(`recuadro-${de}-${cual}`, 'tesela', punto(x + dx, sube + dy, TABLERO), mide, 'oro', {
      ...{ giro, aparte: [0, 1.6, 1.3] },
    });
  const alto = NUMERO.alto.leida + 0.18;
  return [
    liston('izquierda', -ancho / 2, 0, [grueso, alto, fondo + grueso]),
    liston('derecha', ancho / 2, 0, [grueso, alto, fondo + grueso]),
    liston('arriba', 0, fondo / 2, [ancho - grueso, alto, grueso]),
    liston('abajo', 0, -fondo / 2, [ancho - grueso, alto, grueso]),
  ];
}

/* ---- La caché ---- */

const COLUMNAS = 4;
/** Los huecos que hay como mucho en algún paso. */
const HUECOS = 32;
const HONDO = { desde: 3.95, todos: 7.8 } as const;
/** Lo que levanta un hueco del tablero, y cuánto se oscurece y se enciende respecto a las líneas que van en él. */
const HUECO = 0.12;
const TONO_DEL_HUECO = -0.3;
const LUZ_DEL_HUECO = 0.4;
/** La etiqueta de cada conjunto, delante de sus huecos. */
const ETIQUETA = { en: 3.1, fondo: 1.35 } as const;

/** El centro de un hueco. Los conjuntos van uno al lado de otro. Si solo hay uno, se reparte entre las cuatro columnas. */
function enSuHueco({ conjuntos, vias }: Manera, conjunto: number, via: number): readonly [V3, number] {
  const [columna, fila] = conjuntos === 1 ? [via % COLUMNAS, Math.floor(via / COLUMNAS)] : [conjunto, via];
  const paso = HONDO.todos / Math.ceil((conjuntos * vias) / COLUMNAS);
  return [
    punto(TIRA * (columna + 0.5) - ANCHO / 2, HONDO.desde + HONDO.todos - (fila + 0.5) * paso, TABLERO),
    paso,
  ];
}
const subido = ([x, y, z]: V3, encima: number): V3 => {
  const [, y0, z0] = punto(0, 0);
  const [, y1, z1] = punto(0, 0, encima);
  return [x, y + y1 - y0, z + z1 - z0];
};

/** Las líneas que entran alguna vez en la caché. */
const QUE_ENTRAN = [
  ...new Map(
    TODOS_LOS_ESTADOS.flatMap(({ manera, van }) =>
      recorrer(manera, van)
        .huecos.flat()
        .flatMap((una) => (una === null ? [] : [[nombreDe(una), una] as const])),
    ),
  ).values(),
];

function losHuecos(estado: Estado): readonly Solido[] {
  const { manera } = estado;
  const { conjuntos, vias } = manera;
  return hasta(HUECOS).map((cual) => {
    const [conjunto, via] = [cual % conjuntos, Math.floor(cual / conjuntos)];
    const existe = via < vias;
    // Los que no hay en esta caché esperan dentro del primero de su columna, sin verse.
    const [sitio, paso] = enSuHueco(manera, conjunto, existe ? via : 0);
    const encoge = existe ? 1 : 0.8;
    return caja(
      `hueco-${String(cual)}`,
      conjunto === 0 && cual % COLUMNAS === 0 ? 'cache/conjunto' : 'cache',
      sitio,
      [(TIRA - 0.12) * encoge, existe ? HUECO : HUECO / 2, (paso - 0.12) * encoge],
      colorDe(conjunto).material,
      {
        ...{
          giro,
          tono: (colorDe(conjunto).tono ?? 0) + TONO_DEL_HUECO,
          luz: luzDe(estado, `conjunto-${String(conjunto)}`) * LUZ_DEL_HUECO,
        },
        ...(conjunto === 0 && cual % COLUMNAS === 0 && { aparte: HACIA_FUERA }),
      },
    );
  });
}

/** El número de cada conjunto. Si hay uno solo, su etiqueta va de lado a lado y tapa las demás. */
const lasEtiquetas = (estado: Estado): readonly Solido[] =>
  hasta(COLUMNAS).map((conjunto) => {
    const unoSolo = estado.manera.conjuntos === 1;
    const ancha = unoSolo && conjunto === 0;
    const mide: V3 = ancha
      ? [ANCHO - 0.12, 0.12, ETIQUETA.fondo]
      : [TIRA - 0.12, unoSolo ? 0.06 : 0.12, ETIQUETA.fondo - (unoSolo ? 0.2 : 0)];
    return caja(
      `etiqueta-${String(conjunto)}`,
      conjunto === 0 ? 'cache/conjunto' : 'cache',
      punto(ancha ? 0 : TIRA * (conjunto + 0.5) - ANCHO / 2, ETIQUETA.en, TABLERO),
      mide,
      'papel',
      {
        ...{ giro, luz: luzDe(estado, `conjunto-${String(conjunto)}`) },
        ...(conjunto === 0 && { aparte: HACIA_FUERA }),
        impresos: ancha
          ? [letra('un solo conjunto', 1.2, [0, 0])]
          : unoSolo
            ? []
            : [letra(String(conjunto), 1.3, [0, 0])],
      },
    );
  });

type Hueco = readonly [conjunto: number, via: number];
/** Si es de los que salen en el despiece, que son los de la primera columna. */
const esDelPrimero = ({ conjuntos }: Manera, [conjunto, via]: Hueco): boolean =>
  conjunto === 0 && (conjuntos > 1 || via % COLUMNAS === 0);

/** La primera línea de todas es la misma pieza en su matriz y en la caché, y aquí también lleva su placa. */
const PRIMERA: Linea = { de: 'leida', fila: 0, cual: 0 };
function laPlacaDeLaCopia(estado: Estado, hueco: Hueco | undefined): Solido {
  const nombres = ['placa-copia', piezaDe(PRIMERA)] as const;
  // Si no está en la caché, espera dentro de la de su matriz, sin verse.
  if (hueco === undefined)
    return caja(...nombres, enSuMatriz(PRIMERA), [TIRA * 0.8, PLACA / 2, ENTRE_FILAS * 0.8], 'resina', {
      ...{ giro, ...conSuPlaca(PRIMERA) },
    });
  const [sitio, paso] = enSuHueco(estado.manera, ...hueco);
  const mide: V3 = [TIRA - 0.3, PLACA, Math.min(ENTRE_FILAS, paso - 0.3)];
  return caja(...nombres, subido(sitio, HUECO), mide, 'resina', {
    ...{ giro, tono: TONO_DEL_HUECO, luz: luzDe(estado, 'conjunto-0') * LUZ_DEL_HUECO },
    ...(esDelPrimero(estado.manera, hueco) && { aparte: HACIA_FUERA }),
  });
}

function laCache(estado: Estado): readonly Solido[] {
  const { manera, van, cuenta } = estado;
  const { huecos } = recorrer(manera, van);
  const donde = new Map(
    huecos.flatMap((suyo, conjunto) =>
      suyo.flatMap((una, via) => (una === null ? [] : [[nombreDe(una), [conjunto, via] as const] as const])),
    ),
  );
  return [
    caja('tablero-cache', 'cache', punto(0, FONDO / 2), [DE_LA_CACHE, TABLERO, FONDO], 'papel', {
      ...{ giro, tono: TONO_DEL_TABLERO },
      impresos: [letra('la caché', 1.75, [0, FONDO / 2 - NOMBRE / 2], { letra: 'interfaz' })],
    }),
    ...lasEtiquetas(estado),
    ...losHuecos(estado),
    ...QUE_ENTRAN.map((linea): Solido => {
      const nombre = nombreDe(linea);
      const hueco = donde.get(nombre);
      if (hueco === undefined)
        // La que no está en la caché espera dentro de la suya, sin verse, y se va con ella en el despiece.
        return tira(
          ...([`copia-${nombre}`, piezaDe(linea), linea] as const),
          ...([enSuMatriz(linea, debajoDe(linea) + 0.02), estado] as const),
          { encoge: 0.8, ...conSuPlaca(linea) },
        );
      const esLaPrimera = nombre === nombreDe(PRIMERA);
      return tira(
        `copia-${nombre}`,
        // Las demás, en la caché, son de su conjunto.
        esLaPrimera ? 'leida/linea' : esDelPrimero(manera, hueco) ? 'cache/conjunto' : 'cache',
        linea,
        subido(enSuHueco(manera, ...hueco)[0], HUECO + (esLaPrimera ? PLACA : 0)),
        estado,
        { luz: luzDe(estado, nombre), ...(esDelPrimero(manera, hueco) && { aparte: HACIA_FUERA }) },
      );
    }),
    laPlacaDeLaCopia(estado, donde.get(nombreDe(PRIMERA))),
    caja(
      'cuenta',
      'cache',
      punto(0, HONDO.desde + HONDO.todos + 0.3 + CARTEL.fondo / 2, TABLERO),
      [CARTEL.ancho, 0.4, CARTEL.fondo],
      'papel',
      {
        ...{ giro, luz: luzDe(estado, 'cuenta') },
        impresos: [
          letra(cuenta.partes, 1.4, [0, -1]),
          // Con menos cuerpo no se leería en el teléfono cuando la lámina se ve entera.
          letra(cuenta.total, 1.85, [0, 0.8], { letra: 'interfaz' }),
        ],
      },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...laMatriz(estado, 'leida'),
  ...laCache(estado),
  ...laMatriz(estado, 'escrita'),
  ...MATRICES.flatMap((de) => elRecuadro(estado, de)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 42 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
