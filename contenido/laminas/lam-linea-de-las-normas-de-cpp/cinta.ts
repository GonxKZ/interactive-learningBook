/**
 * Una cinta con los años partida en dos renglones, como un texto: el de atrás acaba en 2002 y el de delante sigue desde ahí.
 * Caben así cincuenta años con cada cosa en su fecha y con la letra legible. Encima van los tomos, que se levantan cuando el
 * tiempo llega a ellos, y delante, los carriles de lo que acompaña a cada edición. Un borrador es un montón de paquetes de
 * quinientas páginas, así que se ve cuánto ha engordado la norma.
 *
 * La comparten la lámina de C++ y la de C.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

export const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
export const luzDe = (mira: string | undefined, pieza: string): number => (mira === pieza ? 1 : 0);

/** Lo que dice de cada cosa el estado: hasta qué año ha llegado el tiempo y qué pieza se está mirando. */
export interface Momento {
  readonly hasta: number;
  readonly mira?: string;
}

const SE_PARTE = 2002;
const ANOS_POR_RENGLON = 25;
const ANO = 1.9;
const IZQUIERDA = -24;
export const TABLA = { x: 0.45, ancho: 49.7, alto: 0.25 } as const;
const RENGLON = { atras: -10.2, delante: -5.5, fondo: 4.4 } as const;
/** El renglón de atrás está más lejos, y para que se lea lleva la letra más grande. */
const cuerpoEn = (z: number): number => (z === RENGLON.atras ? 1.42 : 1.25);
/** El canal que queda entre los dos renglones. Por ahí puede ir un hilo sin tapar nada. */
export const ENTRE_RENGLONES = -7.85;
/** Los números van detrás; luego, la raya del tiempo con su marca de cada año, y delante, los tomos. */
const RAYA = 0.52;
const DEL_TOMO = 1;

export const xDe = (ano: number): number =>
  IZQUIERDA + (ano - (ano < SE_PARTE ? SE_PARTE - ANOS_POR_RENGLON : SE_PARTE)) * ANO;
const zDelTomo = (ano: number): number => (ano < SE_PARTE ? RENGLON.atras : RENGLON.delante) + DEL_TOMO;
export const sitioDelTomo = (ano: number): V3 => [xDe(ano), TABLA.alto, zDelTomo(ano)];

/** Los dos renglones, con sus años y una raya dorada hasta donde ha llegado el tiempo. Suben con los tomos que llevan. */
export function cinta(pieza: string, { hasta }: Momento): readonly Solido[] {
  return [
    { cual: 'atras', z: RENGLON.atras, empieza: SE_PARTE - ANOS_POR_RENGLON },
    { cual: 'delante', z: RENGLON.delante, empieza: SE_PARTE },
  ].flatMap(({ cual, z, empieza }) => {
    const lleva = ANO * Math.min(Math.max(hasta - empieza, 0.01), ANOS_POR_RENGLON);
    const deCincoEnCinco = Array.from({ length: ANOS_POR_RENGLON }, (_, i) => empieza + i).filter(
      (ano) => ano % 5 === 0,
    );
    return [
      caja(`cinta-${cual}`, pieza, [TABLA.x, 0, z], [TABLA.ancho, TABLA.alto, RENGLON.fondo], 'carton', {
        ...SUBE,
        impresos: deCincoEnCinco.map((ano) => letra(String(ano), cuerpoEn(z), [xDe(ano) - TABLA.x, -1.45])),
      }),
      {
        ...caja(
          `marcas-${cual}`,
          pieza,
          [IZQUIERDA, TABLA.alto, z - RAYA],
          [0.12, 0.12, 0.4],
          'plastico',
          SUBE,
        ),
        copias: { cuantas: [ANOS_POR_RENGLON + 1, 1, 1], paso: [ANO, 0, 0] },
      },
      caja(
        `pasado-${cual}`,
        pieza,
        [IZQUIERDA + lleva / 2, TABLA.alto, z - RAYA],
        [lleva, 0.08, 0.2],
        'oro',
        SUBE,
      ),
    ];
  });
}

export interface Cosa {
  /** Es también su pieza. */
  readonly id: string;
  readonly ano: number;
  readonly nombre: string;
  readonly ancho: number;
}

/** Una edición. Lo que hubo antes de la primera norma lleva las tapas de otro color. */
export function tomo(
  {
    id,
    ano,
    nombre,
    ancho,
    esNorma = true,
    grueso = 0.5,
  }: Cosa & { readonly esNorma?: boolean; readonly grueso?: number },
  { hasta, mira }: Momento,
): readonly Solido[] {
  const esta = ano <= hasta;
  const [x, z] = [xDe(ano), zDelTomo(ano)];
  const tapas = !esta ? 'papel' : esNorma ? 'laca' : 'aluminio';
  const mas: Mas = { ...SUBE, luz: esta ? luzDe(mira, id) : 0 };
  const dentro = esta ? grueso : 0.01;
  return [
    caja(`${id}/debajo`, id, [x, TABLA.alto, z], [ancho, esta ? 0.12 : 0.02, 2.2], tapas, mas),
    caja(
      `${id}/hojas`,
      id,
      [x + 0.08, TABLA.alto + (esta ? 0.12 : 0.02), z],
      [ancho - 0.24, dentro, 2],
      'papel',
      mas,
    ),
    caja(
      `${id}/encima`,
      id,
      [x, TABLA.alto + dentro + (esta ? 0.12 : 0.02), z],
      [ancho, esta ? 0.14 : 0.02, 2.2],
      tapas,
      {
        ...mas,
        impresos: esta
          ? [letra(nombre, cuerpoEn(z - DEL_TOMO), [0, 0], esNorma ? { tinta: 'claro' } : {})]
          : [],
      },
    ),
  ];
}

const PAQUETE = { paginas: 500, alto: 0.37 } as const;
const FOLIO = { ancho: 4.2, fondo: 2.9 } as const;

/** El borde de delante de los montones. Ahí llegan los hilos de quien trabaja con ese texto. */
export const DELANTE_DEL_MONTON = FOLIO.fondo / 2;

/** Un borrador, a paquetes de quinientas páginas y con lo que sobre encima. */
export function monton(
  { id, ano, nombre, paginas, z }: Omit<Cosa, 'ancho'> & { readonly paginas: number; readonly z: number },
  { hasta, mira }: Momento,
): readonly Solido[] {
  const esta = ano <= hasta;
  const mas: Mas = { ...SUBE, luz: esta ? luzDe(mira, id) : 0 };
  const paquetes = Math.ceil(paginas / PAQUETE.paginas);
  return Array.from({ length: paquetes }, (_, i) => {
    const esElDeArriba = i === paquetes - 1;
    const alto = esElDeArriba ? (paginas / PAQUETE.paginas - i) * PAQUETE.alto : PAQUETE.alto;
    return caja(
      `${id}/${String(i)}`,
      id,
      [xDe(ano) + (i % 2 === 0 ? 0 : 0.12), TABLA.alto + (esta ? i * PAQUETE.alto : i * 0.01), z],
      [FOLIO.ancho, esta ? alto : 0.01, FOLIO.fondo],
      'papel',
      {
        ...mas,
        tono: i % 2 === 0 ? 0 : -0.12,
        impresos: esElDeArriba && esta ? [letra(nombre, 1.2, [0, -0.5])] : [],
      },
    );
  });
}

/** Una ficha en un carril: un documento aparte o una versión de un compilador. */
export function ficha(
  { id, ano, nombre, ancho, z, x = xDe(ano) }: Cosa & { readonly z: number; readonly x?: number },
  { hasta, mira }: Momento,
  material: 'papel' | 'aluminio' = 'papel',
): Solido {
  const esta = ano <= hasta;
  return caja(
    `${id}/ficha`,
    id,
    [x, TABLA.alto, z],
    [ancho, esta ? 0.6 : 0.02, 1.9],
    esta ? material : 'papel',
    {
      ...SUBE,
      luz: esta ? luzDe(mira, id) : 0,
      impresos: esta ? [letra(nombre, 1.2)] : [],
    },
  );
}

export interface Lengueta {
  readonly pieza: string;
  readonly en: V3;
  /** Lo que mide de lado a lado la cosa en la que está metida. */
  readonly ancho: number;
  readonly dice: string;
  /** Por qué lado asoma, o 0 si sigue dentro. */
  readonly asoma: -1 | 0 | 1;
  readonly luz: number;
}

/** Un número escrito en una tira de papel que está entre las hojas. Al preguntar por él, asoma. */
export function lengueta({ pieza, en: [x, y, z], ancho, dice, asoma, luz }: Lengueta): Solido {
  const cuerpo = 1.1;
  const [fuera, dentro] = [anchoDeLetra(dice, cuerpo) + 0.4, 0.35];
  const mide: V3 = [asoma === 0 ? ancho - 0.6 : fuera + dentro, asoma === 0 ? 0.01 : 0.06, 1.6];
  const donde: V3 = [x + (asoma * (ancho + fuera - dentro)) / 2, y, z];
  return caja(`${pieza}/numero`, pieza, donde, mide, 'papel', {
    ...SUBE,
    luz,
    impresos: asoma === 0 ? [] : [letra(dice, cuerpo, [(asoma * dentro) / 2, 0])],
  });
}

/** Lo que va escrito en la ficha de un programa: el código y, debajo, lo que pasa con él según la edición que tiene al lado. */
export interface Escrito {
  readonly codigo: readonly string[];
  readonly dice?: string;
  readonly cuerpo?: number;
}

export interface Programa extends Escrito {
  /** El centro de su borde de delante. */
  readonly en: V3;
}

const renglonesDe = ({
  codigo,
  dice,
}: Escrito): readonly { readonly texto: string; readonly letra: 'codigo' | 'interfaz' }[] => [
  ...codigo.map((texto) => ({ texto, letra: 'codigo' as const })),
  ...(dice === undefined ? [] : [{ texto: dice, letra: 'interfaz' as const }]),
];
const CUERPO_DEL_PROGRAMA = 1.3;

/** Lo que ocupa de lado a lado la ficha de un programa, para poder arrimarla a otra cosa sin pisarla. */
export const anchoDelPrograma = (escrito: Escrito): number => {
  const { cuerpo = CUERPO_DEL_PROGRAMA } = escrito;
  return Math.max(...renglonesDe(escrito).map(({ texto }) => anchoDeLetra(texto, cuerpo))) + 0.6 * cuerpo;
};

/** Va en una ficha oscura, como una pantalla, para que no se confunda con ningún documento. */
export function programa(pieza: string, este: Programa): Solido {
  const {
    cuerpo = CUERPO_DEL_PROGRAMA,
    en: [x, y, z],
  } = este;
  const renglones = renglonesDe(este);
  const [paso, aire] = [1.05 * cuerpo, 0.2 * cuerpo];
  const fondo = renglones.length * paso + aire;
  return caja(
    'programa/ficha',
    pieza,
    [x, y, z - fondo / 2],
    [anchoDelPrograma(este), 0.3, fondo],
    'resina',
    {
      ...SUBE,
      impresos: renglones.map((uno, i) =>
        letra(uno.texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * paso], {
          letra: uno.letra,
          tinta: 'claro',
        }),
      ),
    },
  );
}

/** El suelo de un carril, con su nombre donde no haya nada encima. */
export const carril = (
  pieza: string,
  {
    z,
    fondo,
    rotulo,
    en,
    x = TABLA.x,
    ancho = TABLA.ancho,
  }: {
    readonly z: number;
    readonly fondo: number;
    readonly rotulo: string;
    readonly en: number;
    readonly x?: number;
    readonly ancho?: number;
  },
): Solido =>
  caja(`carril-${pieza}`, pieza, [x, 0, z], [ancho, TABLA.alto, fondo], 'carton', {
    tono: -0.1,
    impresos: [letra(rotulo, 1.25, [en - x, 0], { letra: 'interfaz' })],
  });

/** De una cosa a la edición a la que lleva o al borrador en el que se lee. Es de quien lo tiende. */
export const hilo = (
  { id, de, a, arco = 0.5 }: { readonly id: string; readonly de: V3; readonly a: V3; readonly arco?: number },
  tendida: boolean,
  luz: number,
): readonly Solido[] => flecha(`${id}/hilo`, id, de, a, { radio: 0.12, arco, tendida }, { ...SUBE, luz });
