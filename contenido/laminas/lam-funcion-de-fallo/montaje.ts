/**
 * Una escalera de nueve peldaños, uno por cada número de letras que pueden casar.
 *
 * Se sube de uno en uno, con la letra buena. Cuando la que llega no lo es, se cae por un arco hasta el peldaño que dice
 * la función de fallo, y se prueba allí con la misma letra. La altura de cada peldaño son las letras que casan, así que
 * se ve por qué no se puede caer más de lo que se ha subido. Delante está el patrón, y debajo de cada peldaño, la letra
 * que se espera en él.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'una-c-de-mas' | 'una-z';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'una-c-de-mas', paso: null };

const PATRON = Array.from('abacabab');

/** A dónde se cae desde cada peldaño: lo que mide el borde más largo de las letras que casaban. */
export const FALLO: readonly number[] = [-1, 0, 0, 1, 0, 1, 2, 3, 2];

type DondeEsta = number | 'por-llegar' | 'perdida';

/** Lo que cambia de un paso a otro. */
interface Momento {
  /** En qué peldaño se está. */
  readonly casan: number;
  /** En qué peldaño se está probando la letra, o dónde está si no se prueba en ninguno. */
  readonly letra: DondeEsta;
  /** Desde qué peldaño se acaba de caer. */
  readonly cae?: number;
  /** El peldaño al que se acaba de subir. */
  readonly sube?: number;
  /** Qué letras del patrón se están mirando. */
  readonly miradas?: 'principio' | 'repetido';
}

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const PASOS: Readonly<Record<Estado['recorrido'], readonly Momento[]>> = {
  'una-c-de-mas': [
    { casan: 7, letra: 'por-llegar' },
    { casan: 7, letra: 7 },
    { casan: 7, letra: 7, miradas: 'repetido' },
    { casan: 7, letra: 7, miradas: 'principio' },
    { casan: 3, letra: 3, cae: 7 },
    { casan: 3, letra: 3 },
    { casan: 4, letra: 4, sube: 4 },
  ],
  'una-z': [
    { casan: 7, letra: 7 },
    { casan: 3, letra: 3, cae: 7 },
    { casan: 1, letra: 1, cae: 3 },
    { casan: 0, letra: 'perdida', cae: 1 },
  ],
};

export const estadoDelPaso = ((recorrido, paso) => {
  const suyo = suRecorrido(PASOS, recorrido);
  return { recorrido: suyo, paso: suNumero(PASOS[suyo], paso) };
}) satisfies EstadoDelPaso<Estado>;

const ENTRE = 5.4;
const ANCHO = 5.15;
/** Los peldaños acaban por delante en 3,2. Por detrás son más hondos, y ahí nacen y mueren los arcos. */
const FONDO = 8.2;
const CENTRO = -0.9;
const SUBE = 1.15;

const xDe = (peldano: number): number => (peldano - 4) * ENTRE;
const altoDe = (peldano: number): number => 0.7 + peldano * SUBE;

const impreso = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'] = [0, 0],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({ texto, en, cuerpo, letra: 'codigo', tinta });

const PIEZA_DEL_PELDANO: Readonly<Record<number, string>> = {
  3: 'estados/tres',
  7: 'estados/siete',
  8: 'estados/ocho',
};

const escalera = ({ casan }: Momento): readonly Solido[] =>
  FALLO.map((_, peldano): Solido => ({
    id: `peldano-${String(peldano)}`,
    pieza: PIEZA_DEL_PELDANO[peldano] ?? 'estados',
    forma: 'caja',
    en: [xDe(peldano), 0, CENTRO],
    mide: [ANCHO, altoDe(peldano), FONDO],
    material: peldano === 8 ? 'laca' : 'carton',
    tono: peldano % 2 === 0 ? 0.25 : -0.05,
    ...(peldano === casan ? { luz: 0.45 } : {}),
    impresos: [impreso(String(peldano), 2.7, [0, 2.5], peldano === 8 ? 'claro' : 'tinta')],
  }));

/** Un peón de oro sobre el peldaño en el que se está. Es todo lo que se recuerda del texto. */
const peon = ({ casan }: Momento): readonly Solido[] =>
  (
    [
      { id: 'peon-base', forma: 'cilindro', mide: [1.7, 0.4, 1.7], sube: 0 },
      { id: 'peon-cuerpo', forma: 'cilindro', mide: [0.95, 1.3, 0.95], sube: 0.4 },
      { id: 'peon-cabeza', forma: 'esfera', mide: [1.25, 1.25, 1.25], sube: 1.5 },
    ] as const
  ).map(({ id, forma, mide, sube }) => ({
    id,
    pieza: 'estados',
    forma,
    en: [xDe(casan) - 1.45, altoDe(casan) + sube, -1.4],
    mide,
    material: 'oro',
    aparte: [0, 1.6, 0],
    turno: 0.4,
  }));

const SUELO_DE_DELANTE = 5.9;

function sitioDeLaLetra(donde: DondeEsta): V3 {
  if (donde === 'por-llegar') return [xDe(8), 0, SUELO_DE_DELANTE];
  if (donde === 'perdida') return [xDe(0), 0, SUELO_DE_DELANTE + 4.2];
  return [xDe(donde) + 1.05, altoDe(donde), -1.35];
}

const letraQueLlega = ({ letra }: Momento, cual: string): Solido => ({
  id: 'letra',
  pieza: 'letra',
  forma: 'caja',
  en: sitioDeLaLetra(letra),
  mide: [2.6, 0.9, 2.2],
  material: 'dato',
  luz: letra === 'perdida' ? 0.15 : 0.85,
  aparte: [0, 2.8, 0],
  turno: 0.2,
  impresos: [impreso(cual, 2.6, [0, 0], 'claro')],
});

function piezaDelPatron(lugar: number): string {
  if (lugar < 3) return 'patron/principio';
  return lugar >= 4 && lugar < 7 ? 'patron/repetido' : 'patron';
}

/** El patrón, delante. Cada letra está bajo el peldaño en el que se la espera. */
const patron = ({ miradas }: Momento): readonly Solido[] =>
  PATRON.map((letra, lugar): Solido => {
    const pieza = piezaDelPatron(lugar);
    const enUso = miradas !== undefined && pieza === `patron/${miradas}`;
    return {
      id: `patron-${String(lugar)}`,
      pieza,
      forma: 'caja',
      en: [xDe(lugar), enUso ? 0.7 : 0, SUELO_DE_DELANTE],
      mide: [ANCHO - 0.3, 0.3, 3.8],
      material: 'papel',
      tono: pieza === 'patron' ? -0.2 : 0.35,
      ...(enUso ? { luz: 0.6 } : {}),
      aparte: [0, 0, 2.4],
      turno: 0.7,
      impresos: [impreso(letra, 3.2)],
    };
  });

/** De cada peldaño al siguiente, un escalón de cobre por el borde de atrás. */
const subidas = ({ sube }: Momento): readonly Solido[] =>
  PATRON.map((_, desde): Solido => ({
    id: `subida-${String(desde)}`,
    pieza: 'avanzar',
    forma: 'hilo',
    en: [xDe(desde) + 1.1, altoDe(desde) + 0.1, 0],
    hasta: [xDe(desde + 1) - 1.7, altoDe(desde + 1) + 0.1, 0],
    radio: 0.1,
    arco: 0.7,
    material: 'cobre',
    ...(sube === desde + 1 ? { luz: 1 } : {}),
    aparte: [0, 1, 1],
    turno: 0.55,
  }));

const PIEZA_DE_LA_CAIDA: Readonly<Record<number, string>> = { 3: 'caer/desde-tres', 7: 'caer/desde-siete' };

/** Los arcos por los que se cae. Van por detrás, cada uno en su plano para que ninguno corte a otro. */
const caidas = ({ cae }: Momento): readonly Solido[] =>
  FALLO.flatMap((hasta, desde): readonly Solido[] => {
    if (hasta < 0) return [];
    const pieza = PIEZA_DE_LA_CAIDA[desde] ?? 'caer';
    const pierde = desde - hasta;
    const z = -2.75 - (desde - 1) * 0.3;
    return [
      {
        id: `caida-${String(desde)}`,
        pieza,
        forma: 'hilo',
        en: [xDe(desde) - 0.5, altoDe(desde) + 0.05, z],
        hasta: [xDe(hasta) + 0.6, altoDe(hasta) + 0.05, z],
        radio: pieza === 'caer' ? 0.09 : 0.18,
        arco: 1.6 + pierde * 0.75,
        material: pieza === 'caer' ? 'estaño' : 'cobre',
        ...(cae === desde ? { luz: 1 } : {}),
        aparte: [0, 2.4, -1],
        turno: 0.9,
      },
    ];
  });

export function montaje({ recorrido, paso }: Estado): Montaje {
  // En el papel, la c ya está sobre el siete: es la pregunta de la lámina.
  const momento = PASOS[recorrido][paso ?? 1] ?? { casan: 7, letra: 7 };
  return {
    metros: 0.01,
    pose: { mira: [0, 3.2, 1.2], distancia: 82, grados: -6, altura: 46 },
    solidos: [
      ...escalera(momento),
      ...patron(momento),
      ...subidas(momento),
      ...caidas(momento),
      ...peon(momento),
      letraQueLlega(momento, recorrido === 'una-z' ? 'z' : 'c'),
    ],
  };
}
