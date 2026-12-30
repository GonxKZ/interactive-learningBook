/**
 * Un objeto mirado de cerca. Los demás se quitan de la mesa, y de este se ve cada trozo con su nombre y con lo que vale.
 *
 * Los bytes van en fila, como en la memoria. Un tetón es un byte y en cada fila caben dieciséis. Lo que no tiene tetones
 * no está a escala: son letreros, números de un vector, casillas de una tabla. Las bandejas van en gradas, la de más
 * atrás más alta, para que ninguna tape a la siguiente.
 *
 * Una escena es más grande que la mesa con todos. La cámara se aleja hasta que cabe entera y la deja ahí todos los pasos,
 * que es lo más cerca que se puede ver sin cortarla.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Clase =
  | 'direccion'
  | 'dato'
  | 'malloc'
  | 'marca'
  | 'sobra'
  | 'tabla'
  | 'numero'
  | 'ajeno'
  | 'papel'
  | 'vidrio'
  | 'tapado'
  | 'huella';

export interface Cosa {
  readonly id: string;
  readonly pieza: string;
  readonly clase: Clase;
  /** La fila de su bandeja, el byte de esa fila en el que empieza y cuántos ocupa. */
  readonly en: readonly [fila: number, desde: number, bytes: number];
  /** Las filas que coge, si es más de una. */
  readonly filas?: number;
  /** De arriba abajo. Casi siempre, cómo se llama y cuánto vale. */
  readonly dice: readonly string[];
  /** Lo que se aparta su letra del borde de la izquierda, cuando por él pasan dos hilos. */
  readonly corrida?: number;
}

/** En una fila alta caben el nombre y el valor; en una baja, un renglón; y en una línea, uno de código, más justo. */
type Fila = 'alta' | 'baja' | 'linea';

export interface Bandeja {
  readonly id: string;
  readonly pieza: string;
  readonly filas: readonly Fila[];
  /** Lo que pone en el borde de delante, y el byte bajo el que queda centrado. */
  readonly rotulos: readonly (readonly [texto: string, centro: number])[];
  readonly cosas: readonly Cosa[];
}

/** Un punto de una cosa, contado en bytes desde donde empieza ella. */
type Punta = readonly [cosa: string, byte: number];

export interface Hilo {
  readonly id: string;
  readonly pieza: string;
  readonly de: Punta;
  readonly a: Punta;
}

/** Una fila de fichas de pie, para comparar cuentas de un vistazo. La última puede estar a medias. */
export interface Fichas {
  readonly id: string;
  readonly pieza: string;
  readonly bandeja: string;
  readonly fila: number;
  readonly cuantas: number;
  readonly clase: Clase;
}

/** El suelo de una escena, visto de lado a lado: dónde está cada chispa y hasta dónde llega la caja. */
export interface Suelo {
  readonly pieza: string;
  readonly bandeja: string;
  readonly fila: number;
  readonly chispas: readonly number[];
  readonly caja: readonly [desde: number, hasta: number];
}

export interface Escena {
  /** Del fondo hacia delante. */
  readonly bandejas: readonly Bandeja[];
  readonly hilos?: readonly Hilo[];
  readonly fichas?: readonly Fichas[];
  readonly suelo?: Suelo;
  /** Lo que está pasando, que se enciende y sobresale. */
  readonly luces?: readonly string[];
}

// — Medidas ———————————————————————————————————————————————————————————————————————————————————————————————————————

const BYTE = 2;
const POR_FILA = 16;
const HONDA = { alta: 7.4, baja: 3.8, linea: 3.2 } as const satisfies Readonly<Record<Fila, number>>;
const JUNTA = 0.3;
const MARGEN = 0.9;
/** El borde de delante de una bandeja, donde va su nombre, y lo que hay de una a la siguiente. */
const FALDA = 3;
const HUECO = 0.6;
/** Lo alta que es la bandeja de delante, y lo que sube cada una de las de detrás. */
const PISO = 0.9;
const GRADA = 2.4;
const SOBRESALE = 0.75;
const TETON = { ancho: 1.25, alto: 0.5 } as const;
/** Lo que se deja detrás, en un ladrillo, para los tetones. */
const PARA_LOS_TETONES = 1.6;
const CUERPO = { nombre: 2.4, valor: 2.65, codigo: 2.3, rotulo: 2.5 } as const;
/** Lo que hay entre los dos renglones de una cosa. */
const RENGLON = 2.5;
/** Donde está el centro de la mesa. Así, al pasar de un objeto a verlos todos, la cámara no se mueve. */
const EN_MEDIO: V3 = [0.4, 0, 0];

interface Hechura {
  readonly material: Material;
  readonly tono: number;
  readonly alto: number;
  /** Con tetones y una loseta de papel delante. Lo demás lleva la letra encima. */
  readonly esLadrillo?: true;
  readonly tinta?: Impreso['tinta'];
}
const HECHURA: Readonly<Record<Clase, Hechura>> = {
  direccion: { material: 'cobre', tono: 0, alto: 2.75, esLadrillo: true },
  dato: { material: 'laca', tono: 0.35, alto: 2.75, esLadrillo: true },
  malloc: { material: 'tungsteno', tono: -0.1, alto: 2.75, esLadrillo: true },
  marca: { material: 'oro', tono: 0, alto: 2.75, esLadrillo: true },
  sobra: { material: 'plastico', tono: 0.15, alto: 1.1, tinta: 'claro' },
  tabla: { material: 'oro', tono: 0.25, alto: 1.25 },
  numero: { material: 'laca', tono: 0.45, alto: 1.5 },
  // Lo que hay detrás de un vector y no es suyo.
  ajeno: { material: 'tungsteno', tono: -0.45, alto: 1.5 },
  papel: { material: 'papel', tono: 0.3, alto: 0.5 },
  vidrio: { material: 'vidrio', tono: 0, alto: 0.3 },
  // Un bloque del que se sabe que está y no qué lleva.
  tapado: { material: 'plastico', tono: -0.35, alto: 2.75 },
  huella: { material: 'carton', tono: -0.35, alto: 0.08 },
};

// — Dónde cae cada cosa ———————————————————————————————————————————————————————————————————————————————————————————

/** Lo que ocupa en la mesa una bandeja o una cosa: la esquina del fondo, a la izquierda, y lo que mide. */
interface Sitio {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ancho: number;
  readonly hondo: number;
}

const enX = (byte: number): number => EN_MEDIO[0] + (byte - POR_FILA / 2) * BYTE;
const suma = (numeros: readonly number[]): number => numeros.reduce((a, b) => a + b, 0);
const hondoDe = ({ filas }: Bandeja): number =>
  MARGEN + suma(filas.map((fila) => HONDA[fila] + JUNTA)) + FALDA;

/** Las bandejas, una delante de otra y con el conjunto en medio de la mesa. */
function sitiosDeLasBandejas(bandejas: readonly Bandeja[]): ReadonlyMap<string, Sitio> {
  const total = suma(bandejas.map(hondoDe)) + HUECO * (bandejas.length - 1);
  let z = EN_MEDIO[2] - total / 2;
  return new Map(
    bandejas.map((bandeja, orden): [string, Sitio] => {
      const hondo = hondoDe(bandeja);
      const suyo = {
        x: enX(0) - MARGEN,
        y: PISO + GRADA * (bandejas.length - 1 - orden),
        z,
        ancho: POR_FILA * BYTE + 2 * MARGEN,
        hondo,
      };
      z += hondo + HUECO;
      return [bandeja.id, suyo];
    }),
  );
}

/** Una fila y de cuáles es, que de eso depende dónde va su letra. */
interface SitioDeFila extends Sitio {
  readonly fila: Fila;
}
const enLaFila = ({ filas }: Bandeja, { y, z }: Sitio, cual: number, cuantas = 1): SitioDeFila => {
  const fila = filas[cual] ?? 'baja';
  const hasta = (cuantasFilas: number): number =>
    suma(filas.slice(0, cuantasFilas).map((otra) => HONDA[otra] + JUNTA));
  return {
    x: enX(0),
    y,
    z: z + MARGEN + hasta(cual),
    ancho: POR_FILA * BYTE,
    hondo: hasta(cual + cuantas) - hasta(cual) - JUNTA,
    fila,
  };
};

/** Una cosa y el sitio que ocupa en su bandeja. Lo que va detrás es lo que lleva escrito. */
export const trozo = (
  id: string,
  pieza: string,
  clase: Clase,
  en: Cosa['en'],
  ...dice: readonly string[]
): Cosa => ({
  id,
  pieza,
  clase,
  en,
  dice,
});
/** Bytes que no usa nadie, contados. */
export const sobran = (id: string, pieza: string, en: Cosa['en']): Cosa =>
  trozo(id, pieza, 'sobra', en, 'hueco', String(en[2]));
/** Donde había algo que ya se ha destruido. */
export const huella = (id: string, pieza: string, en: Cosa['en']): Cosa => trozo(id, pieza, 'huella', en);
/** Los bytes que ocuparía un renglón de código. Sirve para que varios empiecen a la misma altura. */
export const loQueOcupa = (texto: string): number => (anchoDeLetra(texto, CUERPO.codigo) + 1.5) / BYTE;

// — Cada cosa ——————————————————————————————————————————————————————————————————————————————————————————————————————

/** El cuerpo de letra que se pide o, si con ese no cabe, el que quepa. */
const queQuepa = (texto: string, ancho: number, cuerpo: number): number =>
  Math.min(cuerpo, (ancho - Math.min(0.45, ancho * 0.12)) / anchoDeLetra(texto, 1));

/**
 * El nombre en pequeño y el valor debajo. Con un solo renglón, es el valor. Van algo hacia atrás, porque los ladrillos de
 * la fila siguiente tapan el borde de delante.
 */
const renglones = (
  dice: readonly string[],
  { ancho, corrida = 0, delValor = CUERPO.valor, atras = 0, tinta }: Hueco,
): readonly Impreso[] =>
  dice.map((texto, i) =>
    letra(
      texto,
      queQuepa(texto, ancho - corrida, i === dice.length - 1 ? delValor : CUERPO.nombre),
      [corrida / 2, (i - (dice.length - 1) / 2) * RENGLON - atras],
      tinta === undefined ? {} : { tinta },
    ),
  );
interface Hueco {
  readonly ancho: number;
  readonly corrida?: Cosa['corrida'];
  /** El cuerpo del último renglón. */
  readonly delValor?: number;
  readonly atras?: number;
  readonly tinta?: Impreso['tinta'];
}
/** Lo que va hacia atrás la letra de lo que es plano. En el código, lo justo para que no la roce el renglón siguiente. */
const HACIA_ATRAS = { alta: 0.6, baja: 0, linea: 0.25 } as const satisfies Readonly<Record<Fila, number>>;

function dibujar({ cosa, sitio, luz }: Puesta): readonly Solido[] {
  const {
    id,
    pieza,
    clase,
    dice,
    corrida,
    en: [, , bytes],
  } = cosa;
  const { material, tono, alto, esLadrillo, tinta } = HECHURA[clase];
  const { x, z, hondo, fila } = sitio;
  const ancho = sitio.ancho - JUNTA;
  const y = sitio.y + (luz > 0 ? SOBRESALE : 0);
  const centro: V3 = [x + sitio.ancho / 2, y, z + hondo / 2];
  const mas: Mas = { tono, luz };
  /** Los bytes, uno a uno. Los que se usan sobresalen por detrás, y los que sobran son agujeros, por delante. */
  const enFila = (altoDeUno: number, suTono: number, enZ: number): Solido => ({
    id: `${id}/bytes`,
    pieza,
    forma: 'cilindro',
    en: [x + BYTE / 2, y + alto, enZ],
    mide: [TETON.ancho, altoDeUno, TETON.ancho],
    material,
    copias: { cuantas: [bytes, 1, 1], paso: [BYTE, 0, 0] },
    luz,
    tono: suTono,
  });
  if (clase === 'sobra') {
    return [
      caja(id, pieza, centro, [ancho, alto, hondo], material, {
        ...mas,
        impresos: renglones(dice, { ancho, atras: 1.1, tinta }),
      }),
      enFila(0.05, -0.5, z + hondo - PARA_LOS_TETONES / 2),
    ];
  }
  if (esLadrillo !== true)
    return [
      caja(id, pieza, centro, [ancho, alto, hondo], material, {
        ...mas,
        impresos: renglones(dice, {
          ancho,
          delValor: fila === 'linea' ? CUERPO.codigo : CUERPO.valor,
          atras: HACIA_ATRAS[fila],
          tinta,
        }),
      }),
    ];
  const loseta = hondo - PARA_LOS_TETONES - 0.4;
  return [
    caja(id, pieza, centro, [ancho, alto, hondo], material, { ...mas, canto: 0.15 }),
    enFila(TETON.alto, tono, z + PARA_LOS_TETONES / 2),
    caja(
      `${id}/loseta`,
      pieza,
      [centro[0], y + alto, z + PARA_LOS_TETONES + loseta / 2],
      [ancho - 0.25, 0.2, loseta],
      'papel',
      { tono: 0.3, luz, impresos: renglones(dice, { ancho: ancho - 0.25, corrida }) },
    ),
  ];
}

/**
 * Dónde se engancha un hilo. En un ladrillo, entre sus tetones. En lo que es plano, en el borde que mira hacia el otro
 * extremo, y así no pasa por encima de su letra.
 */
function enganche({ cosa, sitio, luz }: Puesta, byte: number, otra: Puesta): V3 {
  const { alto, esLadrillo } = HECHURA[cosa.clase];
  const encima = sitio.y + alto + (luz > 0 ? SOBRESALE : 0);
  const x = sitio.x + byte * BYTE;
  if (esLadrillo === true) return [x, encima + TETON.alto, sitio.z + PARA_LOS_TETONES / 2];
  return [x, encima + 0.1, otra.sitio.z < sitio.z ? sitio.z + 0.4 : sitio.z + sitio.hondo - 0.4];
}

function lasFichas(
  { id, pieza, cuantas, clase }: Fichas,
  { x, y, z }: Sitio,
  luz: number,
): readonly Solido[] {
  const { material, tono } = HECHURA[clase];
  const paso = 1.5;
  const enteras = Math.floor(cuantas);
  const parte = cuantas - enteras;
  const una = (cual: string, veces: number, desde: number, alto: number): Solido => ({
    ...caja(`${id}/${cual}`, pieza, [x + 0.75 + desde * paso, y, z + 1.5], [0.85, alto, 2.25], material, {
      tono,
      luz,
    }),
    copias: { cuantas: [veces, 1, 1], paso: [paso, 0, 0] },
  });
  return [una('enteras', enteras, 0, 3.5), ...(parte > 0.05 ? [una('parte', 1, enteras, 3.5 * parte)] : [])];
}

/** Lo que mide en la mesa un número del suelo, y a cuánto de su borde cae el 0. */
const SUELO = { uno: 2.05, cero: 5.4 } as const;
/** Lo que está más allá de este número no cabe. Se corta el suelo y sale en otro trozo, al final. */
const HASTA_AQUI = 11;
const TROZO_DE_LEJOS = { ancho: 4.4, corte: 0.9 } as const;
function elSuelo(
  { pieza, chispas, caja: [desde, hasta] }: Suelo,
  { x, y, z, ancho, hondo }: Sitio,
  luces: readonly string[],
): readonly Solido[] {
  const hayLejos = chispas.some((donde) => donde > HASTA_AQUI);
  const hastaElCorte = ancho - (hayLejos ? TROZO_DE_LEJOS.ancho + TROZO_DE_LEJOS.corte : 0);
  const en = (donde: number): number =>
    x + (donde > HASTA_AQUI ? ancho - TROZO_DE_LEJOS.ancho / 2 : SUELO.cero + donde * SUELO.uno);
  const luzDe = (id: string): number => (luces.includes(id) ? 0.6 : 0);
  const encima = y + 0.5;
  /** Un trozo de suelo con el número de cada una de sus chispas delante de ella. */
  const placa = (cual: string, desdeX: number, suAncho: number, suyas: readonly number[]): Solido => {
    const centro = desdeX + suAncho / 2;
    return caja(cual, pieza, [centro, y, z + hondo / 2], [suAncho, 0.5, hondo], 'papel', {
      tono: 0.3,
      impresos: suyas.map((donde) =>
        letra(String(donde).replace('-', '−'), CUERPO.valor, [
          // El signo queda fuera de la cuenta, y así la cifra cae justo delante de su chispa.
          en(donde) - centro - (donde < 0 ? anchoDeLetra('−', CUERPO.valor) / 2 : 0),
          hondo / 2 - 1.35,
        ]),
      ),
    });
  };
  /** El borde de la caja por dentro. Deja sitio para la chispa que hay en cada extremo. */
  const [a, b] = [en(desde) - 0.95, en(hasta) + 0.95];
  const [fondo, frente] = [z + 1.2, z + 4.3];
  const GRUESO = 0.35;
  const liston = (cual: string, [xa, xb]: readonly [number, number], [za, zb]: readonly [number, number]) =>
    caja(cual, pieza, [(xa + xb) / 2, encima, (za + zb) / 2], [xb - xa, 0.9, zb - za], 'laca', {
      tono: 0.35,
      luz: luzDe('suelo/caja'),
    });
  return [
    placa(
      'suelo',
      x,
      hastaElCorte,
      chispas.filter((donde) => donde <= HASTA_AQUI),
    ),
    ...(hayLejos
      ? [
          placa(
            'suelo/lejos',
            x + ancho - TROZO_DE_LEJOS.ancho,
            TROZO_DE_LEJOS.ancho,
            chispas.filter((donde) => donde > HASTA_AQUI),
          ),
        ]
      : []),
    // Cuatro listones, y no un bloque, para que se vean las chispas que deja dentro.
    liston('suelo/caja', [a - GRUESO, b + GRUESO], [frente, frente + GRUESO]),
    liston('suelo/caja-fondo', [a - GRUESO, b + GRUESO], [fondo - GRUESO, fondo]),
    liston('suelo/caja-desde', [a - GRUESO, a], [fondo, frente]),
    liston('suelo/caja-hasta', [b, b + GRUESO], [fondo, frente]),
    ...chispas.map((donde, i): Solido => ({
      id: `suelo/chispa-${String(i)}`,
      pieza,
      forma: 'esfera',
      en: [en(donde), encima, (fondo + frente) / 2],
      mide: [1.4, 1.4, 1.4],
      material: 'dato',
      luz: 0.4 + luzDe(`suelo/chispa-${String(i)}`),
    })),
  ];
}

// — La escena entera ———————————————————————————————————————————————————————————————————————————————————————————————

interface Puesta {
  readonly cosa: Cosa;
  readonly sitio: SitioDeFila;
  readonly luz: number;
}

export function deCerca({ bandejas, hilos = [], fichas = [], suelo, luces = [] }: Escena): readonly Solido[] {
  const sitios = sitiosDeLasBandejas(bandejas);
  const luzDe = (id: string): number => (luces.includes(id) ? 0.55 : 0);
  const filaDe = (cual: string, fila: number, cuantas?: number): SitioDeFila => {
    const bandeja = bandejas.find(({ id }) => id === cual);
    const sitio = sitios.get(cual);
    if (bandeja === undefined || sitio === undefined)
      throw new RangeError(`No hay ninguna bandeja «${cual}»`);
    return enLaFila(bandeja, sitio, fila, cuantas);
  };
  const puestas = new Map(
    bandejas.flatMap(({ id: cual, cosas }) =>
      cosas.map((cosa): [string, Puesta] => {
        const [fila, desde, bytes] = cosa.en;
        const sitio = { ...filaDe(cual, fila, cosa.filas), x: enX(desde), ancho: bytes * BYTE };
        return [cosa.id, { cosa, sitio, luz: luzDe(cosa.id) }];
      }),
    ),
  );
  const puesta = (cual: string): Puesta => {
    const suya = puestas.get(cual);
    if (suya === undefined) throw new RangeError(`Un hilo va a «${cual}», que no está`);
    return suya;
  };
  return [
    ...bandejas.flatMap(({ id, pieza, rotulos }) => {
      const sitio = sitios.get(id);
      if (sitio === undefined) return [];
      const { x, y, z, ancho, hondo } = sitio;
      const centro = x + ancho / 2;
      return [
        caja(`bandeja-${id}`, pieza, [centro, 0, z + hondo / 2], [ancho, y, hondo], 'carton', {
          tono: -0.05,
          impresos: rotulos.map(([texto, byte]) =>
            letra(texto, CUERPO.rotulo, [enX(byte) - centro, hondo / 2 - FALDA / 2 + 0.1], {
              letra: 'interfaz',
            }),
          ),
        }),
      ];
    }),
    ...[...puestas.values()].flatMap(dibujar),
    ...hilos.flatMap(({ id, pieza, de: [una, desde], a: [otra, hasta] }) => {
      const [sale, llega] = [puesta(una), puesta(otra)];
      const como = { radio: 0.28, arco: 2 };
      return flecha(id, pieza, enganche(sale, desde, llega), enganche(llega, hasta, sale), como, {
        luz: luzDe(id),
      });
    }),
    ...fichas.flatMap((unas) => lasFichas(unas, filaDe(unas.bandeja, unas.fila), luzDe(unas.id))),
    ...(suelo === undefined ? [] : elSuelo(suelo, filaDe(suelo.bandeja, suelo.fila), luces)),
  ];
}
