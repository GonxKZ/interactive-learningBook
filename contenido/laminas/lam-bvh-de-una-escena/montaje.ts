/**
 * A la izquierda, la plaza. Cada caja del árbol que toca el rayo es un marco de cobre. Con cada una que no toca se apaga
 * su trozo de suelo, y todo lo que hay encima se queda sin color. A la derecha está el árbol, con cada cosa en su hoja,
 * y delante, los mismos nodos en su array y uno de ellos abierto en sus 44 bytes.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { MIRADAS, NADIE, NODOS, PLAZA, RAIZ, RAYO, enElRayo, nodo, toca } from './arbol.ts';
import type { Caja, Cosa, Nodo, Punto } from './arbol.ts';

type Campo = 'caja' | 'objeto' | 'padre' | 'hijos' | 'hoja';
export interface Estado {
  readonly caso: 'reposo' | 'disparo' | 'nodo';
  /** Cuántos nodos ha mirado ya el rayo. */
  readonly miradas: number;
  /** El nodo del que se ven los bytes, si se ve alguno. */
  readonly abierto: number | null;
  readonly campo: Campo | null;
}
/** El de los coches, que sale en los dos recorridos. */
const EL_DE_LOS_COCHES = 18;
export const REPOSO: Estado = {
  caso: 'reposo',
  miradas: MIRADAS.length,
  abierto: EL_DE_LOS_COCHES,
  campo: null,
};
const hastaMirar = (numero: number): Estado => ({
  caso: 'disparo',
  miradas: MIRADAS.findIndex((uno) => uno.numero === numero) + 1,
  abierto: numero,
  campo: null,
});
const conCampo = (campo: Campo | null, abierto: number | null = EL_DE_LOS_COCHES): Estado => ({
  caso: 'nodo',
  miradas: 0,
  abierto,
  campo,
});
export const estadoDelPaso = pasosDe<Estado>({
  'un-disparo': [
    { caso: 'disparo', miradas: 0, abierto: null, campo: null },
    ...[RAIZ, EL_DE_LOS_COCHES, 6, 12, 2, 3, 0].map(hastaMirar),
  ],
  'un-nodo': [
    conCampo(null, null),
    conCampo(null),
    ...(['caja', 'objeto', 'padre', 'hijos', 'hoja'] as const).map((campo) => conCampo(campo)),
  ],
}) satisfies EstadoDelPaso<Estado>;

const miradas = (estado: Estado): readonly Nodo[] => MIRADAS.slice(0, estado.miradas);
/** El que se está mirando ahora. En reposo ya se han mirado todos. */
const mirando = (estado: Estado): number | null =>
  estado.caso === 'disparo' ? (miradas(estado).at(-1)?.numero ?? null) : null;

/** Centímetros por metro. */
const E = 1.1;
const SUELO = 0.4;
const HUECO = 0.6;
/** Los bordes de la plaza, en metros. */
const PLANTA = { x0: -1.1, x1: 20.7, z0: 0, z1: 19.1 } as const;
const ANCHO_PLAZA = (PLANTA.x1 - PLANTA.x0) * E;
const FONDO = (PLANTA.z1 - PLANTA.z0) * E;
const ANCHO_ARBOL = 35;
const ANCHO = ANCHO_PLAZA + HUECO + ANCHO_ARBOL;
const FONDO_ARRAY = 11.4;
const IZQUIERDA = -ANCHO / 2;
const ATRAS = -(FONDO + HUECO + FONDO_ARRAY) / 2;
const enLaPlaza = (x: number, z: number, y = 0): V3 => [
  IZQUIERDA + (x - PLANTA.x0) * E,
  SUELO + y * E,
  ATRAS + (z - PLANTA.z0) * E,
];
const enElAire = ([x, y, z]: Punto): V3 => enLaPlaza(x, z, y);

const PAPEL = { material: 'papel', tono: 0.1 } as const;
const CUERPO = 1.8;
const anchoDe = (texto: string, cuerpo = CUERPO): number => (texto.length * 0.6 + 0.3) * cuerpo;
const letrero = (
  id: string,
  pieza: string | null,
  en: V3,
  texto: string,
  mas: Mas = {},
  cuerpo = CUERPO,
): Solido =>
  caja(id, pieza, en, [anchoDe(texto, cuerpo), 0.04, 1.15 * cuerpo], PAPEL.material, {
    tono: 0.4,
    impresos: [letra(texto, cuerpo)],
    ...mas,
  });

interface Parte {
  readonly forma?: 'caja' | 'cilindro' | 'esfera';
  readonly en?: V3;
  readonly mide: V3;
  readonly material: Material;
  readonly mas?: Mas & Pick<Solido, 'copias'>;
}
/** De qué está hecha cada cosa, en metros y desde el centro de su base. Todas miden un metro de alto. */
function partesDe({ clase, nombre, x }: Cosa): readonly Parte[] {
  switch (clase) {
    case 'fuente':
      return [
        { forma: 'cilindro', mide: [4, 0.42, 4], material: 'ceramica' },
        { forma: 'cilindro', mide: [3.4, 0.45, 3.4], material: 'vidrio', mas: { tono: 0.45 } },
        { forma: 'cilindro', mide: [0.5, 0.8, 0.5], material: 'ceramica' },
        { forma: 'cilindro', en: [0, 0.66, 0], mide: [1.7, 0.14, 1.7], material: 'ceramica' },
        {
          forma: 'esfera',
          en: [0, 0.74, 0],
          mide: [0.7, 0.26, 0.7],
          material: 'vidrio',
          mas: { tono: 0.45 },
        },
      ];
    case 'banco': {
      // El respaldo queda del lado de fuera: los dos miran a la fuente.
      const fuera = x < 9 ? -1 : 1;
      const madera = { material: 'carton', mas: { tono: -0.25 } } as const;
      return [
        { ...madera, en: [0, 0.36, 0], mide: [0.8, 0.14, 1.96] },
        { ...madera, en: [0.4 * fuera, 0.46, 0], mide: [0.14, 0.54, 1.96] },
        {
          en: [0, 0, -0.75],
          mide: [0.7, 0.36, 0.16],
          material: 'tungsteno',
          mas: { copias: { cuantas: [1, 1, 2], paso: [0, 0, 1.5] } },
        },
      ];
    }
    case 'farola':
      return [
        { forma: 'cilindro', mide: [0.5, 0.1, 0.5], material: 'tungsteno' },
        { forma: 'cilindro', mide: [0.13, 0.66, 0.13], material: 'tungsteno' },
        { forma: 'esfera', en: [0, 0.56, 0], mide: [0.44, 0.44, 0.44], material: 'oro' },
      ];
    case 'quiosco':
      return [
        { mide: [2.4, 0.62, 2.4], material: 'laca' },
        { en: [0, 0.34, 1.25], mide: [2.4, 0.1, 0.4], material: 'carton' },
        { en: [0, 0.62, 0], mide: [3, 0.1, 3], material: 'papel', mas: { tono: 0.4 } },
        {
          en: [-1.25, 0.71, 0],
          mide: [0.28, 0.04, 3],
          material: 'cobre',
          mas: { copias: { cuantas: [6, 1, 1], paso: [0.5, 0, 0] } },
        },
        { en: [0, 0.74, 0], mide: [1.1, 0.26, 1.1], material: 'laca' },
      ];
    case 'papelera':
      return [
        { forma: 'cilindro', mide: [0.66, 0.9, 0.66], material: 'aluminio' },
        { forma: 'cilindro', en: [0, 0.86, 0], mide: [0.86, 0.12, 0.86], material: 'tungsteno' },
        { forma: 'cilindro', en: [0, 0.97, 0], mide: [0.5, 0.03, 0.5], material: 'resina' },
      ];
    case 'coche': {
      const chapa = {
        material: nombre === 'coche 1' ? 'laca' : 'cobre',
        mas: { tono: 0.1, canto: 0.12 },
      } as const;
      return [
        { ...chapa, en: [0, 0.2, 0], mide: [3.9, 0.38, 1.7] },
        { en: [-0.2, 0.56, 0], mide: [2.1, 0.34, 1.5], material: 'resina' },
        { ...chapa, en: [-0.2, 0.88, 0], mide: [1.8, 0.1, 1.5] },
        {
          en: [-1.2, 0, -0.76],
          mide: [0.72, 0.5, 0.3],
          material: 'plastico',
          mas: { canto: 0.2, copias: { cuantas: [2, 1, 2], paso: [2.4, 0, 1.52] } },
        },
      ];
    }
  }
}
const porVeces = ([x, y, z]: V3, veces: number): V3 => [x * veces, y * veces, z * veces];
interface Retrato {
  /** Centímetros por metro. */
  readonly escala: number;
  /** Sin color: ya no hace falta mirarla. */
  readonly apagada: boolean;
  /** Con lo que daba a la derecha hacia quien mira. */
  readonly deCara?: boolean;
}
/** Una cosa de la plaza, sobre un punto. */
function retrato(
  id: string,
  pieza: string,
  una: Cosa,
  [x, y, z]: V3,
  { escala, apagada, deCara = false }: Retrato,
  mas: Mas = {},
): readonly Solido[] {
  const girar = ([a, b, c]: V3): V3 => (deCara ? [-c, b, a] : [a, b, c]);
  const medidas = ([a, b, c]: V3): V3 => (deCara ? [c, b, a] : [a, b, c]);
  return partesDe(una).map(({ forma = 'caja', en = [0, 0, 0], mide, material, mas: suyo }, i): Solido => {
    const [a, b, c] = porVeces(girar(en), escala);
    const copias = suyo?.copias;
    return {
      id: `${id}/${String(i)}`,
      pieza,
      forma,
      en: [x + a, y + b, z + c],
      mide: porVeces(medidas(mide), escala),
      material: apagada ? 'oxido' : material,
      ...suyo,
      ...(apagada && { tono: i % 2 === 0 ? -0.1 : 0.15 }),
      ...(suyo?.canto !== undefined && { canto: suyo.canto * escala }),
      ...(copias !== undefined && {
        copias: { cuantas: medidas(copias.cuantas), paso: porVeces(girar(copias.paso), escala) },
      }),
      ...mas,
    };
  });
}
/** Lo que el rayo no toca se queda en gris, en la plaza y en el árbol. Es mate para que sea el mismo gris en todas partes. */
const DESCARTADO = { material: 'plastico', tono: 0.65 } as const;
/** Las cosas que cuelgan de algún nodo que el rayo no toca. */
const apagadas = (estado: Estado): ReadonlySet<number> =>
  new Set(miradas(estado).flatMap((uno) => (toca(uno.caja) === null ? uno.cosas : [])));

/** La pieza a la que pertenece un nodo del árbol: la rama más pequeña de las que se explican. */
function ramaDe({ numero, padre }: Nodo): string {
  switch (numero) {
    case RAIZ:
      return 'raiz';
    case EL_DE_LOS_COCHES:
      return 'rama-de-abajo';
    case 6:
      return 'rama-de-arriba';
    case 12:
      return 'farolas-lejanas';
    case 2:
      return 'fuente-y-bancos';
    default:
      return ramaDe(nodo(padre));
  }
}
const HONDO = Math.max(...NODOS.map(({ nivel }) => nivel));

const medio = (a: number, b: number): number => (a + b) / 2;
/** El hueco que deja cada caja por fuera, para que no se pise con las que lleva dentro. */
const holgura = ({ nivel }: Nodo): number => 0.12 + (HONDO - nivel) * 0.14;
/** El centro de una caja en la plaza, y lo que mide con su holgura. */
function planta(suyo: Nodo): { readonly centro: V3; readonly ancho: number; readonly fondo: number } {
  const { desde, hasta } = suyo.caja;
  return {
    centro: enLaPlaza(medio(desde[0], hasta[0]), medio(desde[2], hasta[2])),
    ancho: (hasta[0] - desde[0]) * E + 2 * holgura(suyo),
    fondo: (hasta[2] - desde[2]) * E + 2 * holgura(suyo),
  };
}
const VARILLA = 0.13;
const ALTO_CAJA = E + 0.3;
function marco(id: string, pieza: string, suyo: Nodo, y: number, material: Material, mas: Mas = {}): Solido {
  const { centro, ancho, fondo } = planta(suyo);
  const vuelta = (menos: number) => {
    const [a, b] = [ancho / 2 - menos, fondo / 2 - menos];
    return [
      [-a, -b],
      [a, -b],
      [a, b],
      [-a, b],
    ] as const;
  };
  return {
    id,
    pieza,
    forma: 'hoja',
    en: [centro[0], centro[1] + y, centro[2]],
    material,
    grosor: VARILLA,
    hoja: { contorno: vuelta(0), huecos: [vuelta(VARILLA)] },
    ...mas,
  };
}

/** Las cajas que se han mirado, puestas sobre la plaza. */
function cajasEnLaPlaza(estado: Estado): readonly Solido[] {
  const ahora = mirando(estado);
  const enReposo = estado.caso === 'reposo';
  const vistas = estado.campo === 'caja' ? [nodo(EL_DE_LOS_COCHES)] : miradas(estado);
  return vistas.flatMap((suyo): readonly Solido[] => {
    const id = `marco-${String(suyo.numero)}`;
    const entera = suyo.numero === ahora || estado.campo === 'caja';
    const pieza = enReposo ? 'plaza' : estado.campo === 'caja' ? 'nodo/caja' : ramaDe(suyo);
    const { centro, ancho, fondo } = planta(suyo);
    const descartada = estado.campo === null && toca(suyo.caja) === null;
    const { material, ...tono } = descartada ? DESCARTADO : ({ material: 'cobre' } as const);
    const mas: Mas = { ...tono, ...(entera && { luz: descartada ? 0.12 : 0.3 }) };
    return [
      ...(descartada
        ? [
            caja(`apagado-${String(suyo.numero)}`, pieza, centro, [ancho, 0.06, fondo], material, {
              tono: DESCARTADO.tono + 0.15,
            }),
          ]
        : []),
      ...(suyo.esHoja && !entera ? [] : [marco(id, pieza, suyo, 0.03, material, mas)]),
      ...(entera
        ? [
            marco(`${id}/arriba`, pieza, suyo, ALTO_CAJA, material, mas),
            {
              ...caja(
                `${id}/postes`,
                pieza,
                [centro[0] - (ancho - VARILLA) / 2, centro[1], centro[2] - (fondo - VARILLA) / 2],
                [VARILLA, ALTO_CAJA, VARILLA],
                material,
                mas,
              ),
              copias: { cuantas: [2, 1, 2], paso: [ancho - VARILLA, 0, fondo - VARILLA] },
            } as const,
          ]
        : []),
    ];
  });
}

const bola = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  mide: number,
  mas: Mas & { readonly material?: Material } = {},
): Solido => ({
  id,
  pieza,
  forma: 'esfera',
  en: [x, y - mide / 2, z],
  mide: [mide, mide, mide],
  material: 'cobre',
  luz: 0.45,
  ...mas,
});

const primero = Math.min(
  ...MIRADAS.filter(({ esHoja }) => esHoja).flatMap(({ caja: suya }) => toca(suya)?.[0] ?? []),
);
/** El disparo. Mientras se busca cruza la plaza entera, y al final se queda en lo primero que toca. */
function disparo(estado: Estado): readonly Solido[] {
  if (estado.caso === 'nodo') return [];
  const choca = estado.miradas === MIRADAS.length;
  const [de, a, hasta] = [enElAire(RAYO.p), enElAire(enElRayo(choca ? primero : 1)), enElAire(enElRayo(1))];
  const ahora = miradas(estado).at(-1);
  const entre = estado.caso === 'disparo' && ahora !== undefined ? toca(ahora.caja) : null;
  return [
    bola('quien-dispara', 'rayo', de, 0.9),
    { id: 'rayo', pieza: 'rayo', forma: 'hilo', en: de, hasta: a, radio: 0.12, material: 'cobre', luz: 0.45 },
    bola('punta', 'rayo', a, choca ? 0.8 : 0.5),
    ...(choca
      ? [
          {
            id: 'lo-que-seguiria',
            pieza: 'rayo',
            forma: 'hilo',
            en: a,
            hasta,
            radio: 0.05,
            material: 'aluminio',
          } as const,
        ]
      : []),
    // Por dónde entra en la caja y por dónde sale.
    ...(entre ?? []).map((t, i) => bola(`cruce-${String(i)}`, 'rayo', enElAire(enElRayo(t)), 0.55)),
  ];
}

function plaza(estado: Estado): readonly Solido[] {
  const centro: V3 = [IZQUIERDA + ANCHO_PLAZA / 2, 0, ATRAS + FONDO / 2];
  const dados = new Set(miradas(estado).flatMap((uno) => (uno.esHoja && toca(uno.caja) ? uno.cosas : [])));
  const ahora = mirando(estado);
  const sinColor = apagadas(estado);
  const losas = 2 * E;
  return [
    caja('plaza', 'plaza', centro, [ANCHO_PLAZA, SUELO, FONDO], 'ceramica', { tono: 0.35 }),
    // Las juntas del suelo, cada dos metros.
    ...([0, 2] as const).map((eje): Solido => {
      const cuantas = Math.floor((eje === 0 ? ANCHO_PLAZA : FONDO) / losas);
      const corre = -((cuantas - 1) * losas) / 2;
      const deLado = eje === 0;
      return {
        ...caja(
          `juntas-${String(eje)}`,
          'plaza',
          [centro[0] + (deLado ? corre : 0), SUELO, centro[2] + (deLado ? 0 : corre)],
          deLado ? [0.05, 0.01, FONDO] : [ANCHO_PLAZA, 0.01, 0.05],
          'ceramica',
          { tono: -0.1 },
        ),
        copias: {
          cuantas: deLado ? [cuantas, 1, 1] : [1, 1, cuantas],
          paso: deLado ? [losas, 0, 0] : [0, 0, losas],
        },
      };
    }),
    ...PLAZA.flatMap((una, i) => {
      const pieza = una.nombre === 'fuente' ? 'fuente' : una.nombre === 'banco 2' ? 'banco-lejano' : 'plaza';
      const suya = ahora !== null && nodo(ahora).esHoja && nodo(ahora).objeto === i;
      return retrato(
        `cosa-${String(i)}`,
        pieza,
        una,
        enLaPlaza(una.x + una.ancho / 2, una.z + una.fondo / 2, 0.06),
        { escala: E, apagada: sinColor.has(i) },
        { aparte: [0, 1.6, 0], turno: 0.4, ...(dados.has(i) && suya && { luz: 0.5 }) },
      );
    }),
  ];
}

const HOJAS = NODOS.filter(({ esHoja }) => esHoja);
const COLUMNA = 3.12;
const [ARBOL_X, ARBOL_Z] = [IZQUIERDA + ANCHO_PLAZA + HUECO + ANCHO_ARBOL / 2, ATRAS + 1.7];
const FILA_DE_HOJAS = ATRAS + FONDO - 2.75;
/** Cada padre, en medio de sus hijos. Las hojas van todas delante, en una fila. */
function sitioDe(suyo: Nodo): V3 {
  const columna = (uno: Nodo): number =>
    uno.esHoja
      ? HOJAS.indexOf(uno) - (HOJAS.length - 1) / 2
      : medio(columna(nodo(uno.hijos[0])), columna(nodo(uno.hijos[1])));
  return [
    ARBOL_X + columna(suyo) * COLUMNA,
    SUELO,
    suyo.esHoja ? FILA_DE_HOJAS : ARBOL_Z + suyo.nivel * 2.95,
  ];
}
const FICHA = { alto: 0.45, fondo: 2.2, fondoHoja: 4.6 } as const;

/** De qué color va un nodo: sin mirar, tocado o descartado. */
function colorDe(estado: Estado, suyo: Nodo): Pick<Solido, 'material' | 'tono' | 'luz'> {
  if (!miradas(estado).includes(suyo)) return { material: 'papel', tono: -0.2 };
  const luz = suyo.numero === mirando(estado) ? 0.5 : 0;
  return toca(suyo.caja) === null ? { ...DESCARTADO, luz } : { material: 'cobre', luz };
}
/** Los nodos a los que lleva el campo del que se habla. */
function enlazados({ campo, abierto }: Estado): readonly number[] {
  if (abierto === null) return [];
  const { padre, hijos, numero } = nodo(abierto);
  if (campo === 'padre') return [padre];
  if (campo === 'hijos') return hijos;
  return campo === 'hoja' ? [numero] : [];
}

function arbol(estado: Estado): readonly Solido[] {
  const enReposo = estado.caso === 'reposo';
  const lleva = enlazados(estado);
  const sinColor = apagadas(estado);
  return [
    caja(
      'tablero-del-arbol',
      'arbol',
      [ARBOL_X, 0, ATRAS + FONDO / 2],
      [ANCHO_ARBOL, SUELO, FONDO],
      'papel',
      {
        tono: PAPEL.tono,
      },
    ),
    ...NODOS.flatMap((suyo): readonly Solido[] => {
      const { numero, esHoja, padre } = suyo;
      const [x, y, z] = sitioDe(suyo);
      const id = `ficha-${String(numero)}`;
      const pieza = enReposo ? ramaDe(suyo) : 'arbol';
      const { material, tono = 0, luz = 0 } = colorDe(estado, suyo);
      const fondo = esHoja ? FICHA.fondoHoja : FICHA.fondo;
      const enSuParte = esHoja ? z + fondo / 2 - 1.1 : z;
      const suPadre = padre === NADIE ? null : sitioDe(nodo(padre));
      const una = esHoja ? PLAZA[suyo.objeto] : undefined;
      return [
        caja(id, pieza, [x, y, z], [COLUMNA - 0.3, FICHA.alto, fondo], material, {
          tono,
          luz: lleva.includes(numero) ? 0.6 : luz,
        }),
        letrero(`numero-${String(numero)}`, pieza, [x, y + FICHA.alto, enSuParte], String(numero)),
        ...(una === undefined
          ? []
          : retrato(
              `hoja-${String(numero)}`,
              pieza,
              una,
              [x, y + FICHA.alto, z - 0.95],
              {
                escala: 2.3 / Math.max(una.ancho, una.fondo),
                apagada: sinColor.has(suyo.objeto),
                deCara: una.clase === 'banco',
              },
              { aparte: [0, 1.4, 0], turno: 0.5 },
            )),
        ...(suPadre === null
          ? []
          : [
              {
                id: `rama-${String(numero)}`,
                pieza: 'arbol',
                forma: 'hilo',
                en: [suPadre[0], y + 0.2, suPadre[2] + FICHA.fondo / 2],
                hasta: [x, y + 0.2, z - fondo / 2],
                radio: miradas(estado).includes(suyo) ? 0.11 : 0.07,
                material: miradas(estado).includes(suyo) ? 'cobre' : 'aluminio',
                luz: numero === mirando(estado) ? 0.6 : 0,
              } as const,
            ]),
      ];
    }),
    ...(estado.miradas === 0
      ? []
      : [
          letrero(
            'cuantas',
            null,
            [ARBOL_X - ANCHO_ARBOL / 2 + 8.6, SUELO, ARBOL_Z],
            `${String(estado.miradas)} ${estado.miradas === 1 ? 'caja' : 'cajas'} de ${String(NODOS.length)}`,
            { tono: PAPEL.tono },
          ),
        ]),
  ];
}

const DELANTE = ATRAS + FONDO + HUECO;
const CELDA = { paso: 2.8, alto: 0.8, fondo: 2.7, z: DELANTE + 1.9 } as const;
const enElArray = (numero: number): number => (numero - (NODOS.length - 1) / 2) * CELDA.paso;
const SALE = 0.45;
const CUERPO_ARRAY = 1.85;

function array(estado: Estado): readonly Solido[] {
  const lleva = enlazados(estado);
  const seHabla = estado.caso === 'nodo' && estado.abierto === null;
  return [
    caja('tablero-del-array', null, [0, 0, DELANTE + FONDO_ARRAY / 2], [ANCHO, SUELO, FONDO_ARRAY], 'papel', {
      tono: PAPEL.tono,
    }),
    ...NODOS.flatMap((suyo): readonly Solido[] => {
      const { numero } = suyo;
      const { material, tono = 0, luz = 0 } = colorDe(estado, suyo);
      const y = SUELO + (numero === estado.abierto ? SALE : 0);
      const x = enElArray(numero);
      const encendida = seHabla ? 0.2 : lleva.includes(numero) ? 0.6 : luz;
      return [
        caja(
          `celda-${String(numero)}`,
          'array',
          [x, y, CELDA.z],
          [CELDA.paso - 0.14, CELDA.alto, CELDA.fondo],
          material,
          {
            tono,
            luz: encendida,
          },
        ),
        // Las veintiuna no se leen a la vez en un teléfono, así que el array no las cuenta como suyas.
        caja(
          `posicion-${String(numero)}`,
          null,
          [x, y + CELDA.alto, CELDA.z],
          [anchoDe(String(numero), CUERPO_ARRAY) - 0.28, 0.04, 0.86 * CUERPO_ARRAY],
          PAPEL.material,
          { tono: 0.4, impresos: [letra(String(numero), CUERPO_ARRAY)] },
        ),
      ];
    }),
  ];
}

/** Lo que mide un byte en la regla de delante. */
const BYTE = (NODOS.length * CELDA.paso - 0.14) / 44;
const PALABRA = 4 * BYTE;
const REGLA = { alto: 0.7, fondo: 2.4, z: DELANTE + 7.4 } as const;
const enLaRegla = (byte: number): number => (byte - 22) * BYTE;
const deCorrido = (numero: number): string => String(numero).replace('-', '−');

function bytes(estado: Estado): readonly Solido[] {
  if (estado.abierto === null) return [];
  const { caja: suya, objeto, padre, hijos, esHoja, numero } = nodo(estado.abierto);
  const { campo } = estado;
  const y = SUELO + 0.15;
  const encendido = (cual: Campo): Mas => (campo === cual ? { luz: 0.5 } : {});
  const valor = (cual: Campo, palabra: number, cuanto: number, material: Material): readonly Solido[] => {
    const x = enLaRegla(4 * palabra + 2);
    const mas: Mas = { aparte: [0, 0.9, 0], turno: 0.4 };
    return [
      caja(
        `palabra-${String(palabra)}`,
        `nodo/${cual}`,
        [x, y, REGLA.z],
        [PALABRA - 0.1, REGLA.alto, REGLA.fondo],
        material,
        { ...mas, ...encendido(cual) },
      ),
      letrero(
        `valor-${String(palabra)}`,
        `nodo/${cual}`,
        [x, y + REGLA.alto, REGLA.z],
        deCorrido(cuanto),
        mas,
      ),
    ];
  };
  const nombre = (cual: Campo, texto: string, [de, a]: readonly [number, number]): Solido =>
    letrero(
      `nombre-${texto.replace(' ', '-')}`,
      `nodo/${cual}`,
      [enLaRegla(medio(de, a)), SUELO, REGLA.z + 2.6],
      texto,
      { tono: PAPEL.tono },
      1.7,
    );
  const numeros = [...suya.desde, ...suya.hasta];
  const enlace = (cual: Campo, palabra: number, a: number): readonly Solido[] =>
    a === NADIE
      ? []
      : flecha(
          `enlace-${String(palabra)}`,
          `nodo/${cual}`,
          [enLaRegla(4 * palabra + 2), y + REGLA.alto * 0.6, REGLA.z - REGLA.fondo / 2],
          [enElArray(a), SUELO + CELDA.alto * 0.6, CELDA.z + CELDA.fondo / 2],
          { arco: 0.3, radio: 0.11 },
          { luz: campo === cual ? 1 : 0.1 },
        );
  const x = enElArray(numero);
  const [atras, delante] = [CELDA.z + CELDA.fondo / 2, REGLA.z - REGLA.fondo / 2];
  const largo = 44 * BYTE;
  return [
    // La celda que ha salido del array, agrandada hasta que se ven sus bytes.
    {
      id: 'lupa',
      forma: 'hoja',
      en: [0, SUELO + 0.01, 0],
      material: 'carton',
      tono: 0.3,
      grosor: 0.03,
      hoja: {
        contorno: [
          [x - CELDA.paso / 2, atras - 0.2],
          [x + CELDA.paso / 2, atras - 0.2],
          [largo / 2, delante + 0.2],
          [-largo / 2, delante + 0.2],
        ],
      },
    },
    caja('regla', 'nodo', [0, SUELO, REGLA.z], [largo + 0.6, 0.15, REGLA.fondo + 0.5], 'carton'),
    // Sube con los bloques al despiezar, y así no se lo comen.
    letrero('cuanto-mide', 'nodo', [-largo / 2 + 4.8, SUELO + 0.04, atras + 1.2], '44 bytes', {
      tono: PAPEL.tono,
      aparte: [0, 0.9, 0],
      turno: 0.4,
    }),
    ...numeros.flatMap((cuanto, i) => valor('caja', i, cuanto, i < 3 ? 'cobre' : 'oro')),
    ...valor('objeto', 6, objeto, 'electrodo'),
    ...valor('padre', 7, padre, 'laca'),
    ...hijos.flatMap((hijo, i) => valor('hijos', 8 + i, hijo, 'laca')),
    caja(
      'es-hoja',
      'nodo/hoja',
      [enLaRegla(40.5), y, REGLA.z],
      [BYTE - 0.06, REGLA.alto, REGLA.fondo],
      'oxido',
      { aparte: [0, 0.9, 0], turno: 0.4, ...encendido('hoja') },
    ),
    caja(
      'es-hoja/valor',
      'nodo/hoja',
      [enLaRegla(40.5), y + REGLA.alto, REGLA.z],
      [BYTE - 0.2, 0.04, 1.15 * CUERPO],
      PAPEL.material,
      { tono: 0.4, impresos: [letra(esHoja ? '1' : '0', CUERPO)], aparte: [0, 0.9, 0], turno: 0.4 },
    ),
    // Los tres bytes que no guardan nada: el fondo de la regla, con sus rayas.
    {
      ...caja(
        'relleno',
        'nodo/hoja',
        [enLaRegla(41.5), y, REGLA.z],
        [BYTE - 0.3, 0.05, REGLA.fondo - 0.5],
        'carton',
        {
          tono: -0.3,
        },
      ),
      copias: { cuantas: [3, 1, 1], paso: [BYTE, 0, 0] },
    },
    nombre('caja', 'una esquina', [0, 12]),
    nombre('caja', 'la otra', [12, 24]),
    nombre('objeto', 'cosa', [24, 28]),
    nombre('padre', 'padre', [28, 32]),
    nombre('hijos', 'hijos', [32, 40]),
    nombre('hoja', 'hoja', [40, 44]),
    ...enlace('padre', 7, padre),
    ...hijos.flatMap((hijo, i) => enlace('hijos', 8 + i, hijo)),
  ];
}

/** Las dos esquinas de la caja, donde caen en la plaza. */
function esquinas({ campo, abierto }: Estado): readonly Solido[] {
  if (campo !== 'caja' || abierto === null) return [];
  const { desde, hasta }: Caja = nodo(abierto).caja;
  return [desde, hasta].map((punto, i) =>
    bola(`esquina-${String(i)}`, 'nodo/caja', enElAire(punto), 0.9, { material: i === 0 ? 'cobre' : 'oro' }),
  );
}

const todo = (estado: Estado): readonly Solido[] => [
  ...plaza(estado),
  ...cajasEnLaPlaza(estado),
  ...esquinas(estado),
  ...disparo(estado),
  ...arbol(estado),
  ...array(estado),
  ...bytes(estado),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose } = conCamara(todo(REPOSO), { grados: 0, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 0.01, pose, solidos: todo(estado) });
