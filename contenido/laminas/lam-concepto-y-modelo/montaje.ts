/**
 * Dos listas de cajas, delante la del programa y al fondo su copia. Las cajas son todas iguales, y en ninguna pone lo que
 * lleva. A cada una le sigue lo suyo, con los bytes a escala: delante, la dirección de su tabla, y después, el dato. Las
 * tablas están en medio porque son de las dos listas. Es lo único que comparten, y lo único que sabe de qué tipo era.
 *
 * Los valores son los de `documento.cpp`, y los tamaños, los de sus tres modelos en un x86-64: 16, 40 y 16 bytes.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Lo que hay ya de la copia: nada, las cajas vacías, o las cajas y lo que lleva la primera, dos o las tres. */
  readonly copia: 0 | 1 | 2 | 3 | 4;
  /** Lo que se mira, y de cuál de los tres. */
  readonly mira?: 'listas' | 'caja' | 'su-tabla' | 'pintar' | 'copiar' | 'dato' | 'dibujado';
  readonly cual?: 0 | 1 | 2;
}

const COPIADO = 4;
export const REPOSO: Estado = { copia: COPIADO };
export const estadoDelPaso = pasosDe<Estado>({
  'dibujar-un-circulo': [
    { copia: COPIADO, mira: 'caja', cual: 2 },
    { copia: COPIADO, mira: 'su-tabla', cual: 2 },
    { copia: COPIADO, mira: 'pintar', cual: 2 },
    { copia: COPIADO, mira: 'dibujado', cual: 2 },
  ],
  'copiar-el-documento': [
    { copia: 1, mira: 'listas' },
    { copia: 1, mira: 'caja', cual: 0 },
    { copia: 1, mira: 'copiar', cual: 0 },
    { copia: 2, mira: 'dato', cual: 0 },
    { copia: 3, mira: 'copiar', cual: 1 },
    { copia: 4, mira: 'copiar', cual: 2 },
    { copia: 4, mira: 'listas' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que se ve de lo que todavía no está. */
const HUELLA = 0.06;
/** Lo que mide un byte a lo ancho. */
const BYTE = 0.55;
const JUNTA = 0.06;

interface Tipo {
  readonly id: 'numero' | 'texto' | 'circulo';
  readonly tipo: string;
  readonly dato: string;
  /** Los bytes del dato, y los de relleno que lleva detrás. */
  readonly bytes: number;
  readonly relleno: number;
  readonly x: number;
  readonly ancho: number;
  readonly material: Material;
}
const TIPOS: readonly Tipo[] = [
  { id: 'numero', tipo: 'int', dato: '7', bytes: 4, relleno: 4, x: -18.6, ancho: 12.6, material: 'cobre' },
  {
    id: 'texto',
    tipo: 'std::string',
    dato: '"hola"',
    bytes: 32,
    relleno: 0,
    x: 0,
    ancho: 22.6,
    material: 'ceramica',
  },
  {
    id: 'circulo',
    tipo: 'Circulo',
    dato: '3',
    bytes: 4,
    relleno: 4,
    x: 18.6,
    ancho: 12.6,
    material: 'oxido',
  },
];

/** De delante atrás: la lista, lo que lleva, las tablas, y otra vez lo mismo para la copia. */
const Z = {
  original: { lista: 10.5, modelo: 6 },
  tablas: 0,
  copia: { lista: -10.5, modelo: -5.8 },
} as const;
type Lista = 'original' | 'copia';
const FONDO_DE_MODELO = 4.4;
const FONDO_DE_TABLA = 5;
/** Lo de más lejos, con la letra más grande. */
const cuerpoEn = (z: number): number => 1.28 - 0.013 * z;

const SUBE: Mas = { aparte: [0, 1.4, 0], turno: 0.3 };

/* Las cajas ----------------------------------------------------------------------------------------- */

const CAJA = 8 * BYTE;
const ALTO_DE_CAJA = 1.5;
const xDeLaCaja = (cual: number): number => (cual - 1) * CAJA;

function lista(estado: Estado, cual: Lista): readonly Solido[] {
  const { copia, mira } = estado;
  const z = Z[cual].lista;
  const hay = cual === 'original' || copia >= 1;
  const enLista = mira === 'listas';
  return [
    tarjeta(
      `nombre-${cual}`,
      'documento',
      [-11, SUELO, z],
      { renglones: [cual === 'original' ? 'doc' : 'copia'], cuerpo: cuerpoEn(z), ancho: 6, grosor: 0.2 },
      { luz: enLista ? 0.5 : 0, ...SUBE },
    ),
    ...TIPOS.map(({ id }, i) =>
      caja(
        `caja-${cual}-${id}`,
        cual === 'original' ? `documento/${id}` : 'documento',
        [xDeLaCaja(i), SUELO, z],
        [CAJA - JUNTA, hay ? ALTO_DE_CAJA : HUELLA, 2.6],
        'carton',
        {
          tono: -0.35,
          luz: enLista || (cual === 'original' && mira === 'caja' && estado.cual === i) ? 1 : 0,
          impresos: hay ? [letra('?', cuerpoEn(z) * 1.1)] : [],
          ...SUBE,
        },
      ),
    ),
  ];
}

/* Lo que lleva cada una ----------------------------------------------------------------------------- */

/** Dónde empieza cada modelo, y dónde están sus dos renglones: el nombre detrás y los bytes delante. */
const izquierdaDe = ({ x, ancho }: Tipo): number => x - ancho / 2 + 0.3;
const NOMBRE = -1.2;
const BYTES = 1.1;

function modelo(estado: Estado, cual: Lista, i: number): readonly Solido[] {
  const suyo = TIPOS[i];
  if (suyo === undefined) return [];
  const { id, tipo, dato, bytes, relleno, x, ancho, material } = suyo;
  const { copia, mira } = estado;
  const z = Z[cual].modelo;
  const hay = cual === 'original' || copia >= i + 2;
  const esEste = estado.cual === i;
  // Lo que sale nuevo es de la pieza del paso, y así el teléfono lo enseña con ella.
  const saleAhora = cual === 'copia' && hay && esEste && copia === i + 2;
  const pieza =
    cual === 'original' || (saleAhora && mira === 'dato')
      ? `modelos/${id}`
      : saleAhora && mira === 'copiar'
        ? `tablas/${id}`
        : 'modelos';
  const alto = (cuanto: number): number => (hay ? cuanto : HUELLA / 3);
  const izquierda = izquierdaDe(suyo);
  const byte = (nombre: string, desde: number, cuantos: number, de: Material, mas: Mas): Solido =>
    caja(
      `${nombre}-${cual}-${id}`,
      pieza,
      [izquierda + (desde + cuantos / 2) * BYTE, SUELO + alto(0.3), z + BYTES],
      [cuantos * BYTE - JUNTA, alto(0.5), 1.8],
      hay ? de : 'carton',
      { ...SUBE, ...mas },
    );
  const conDato =
    esEste &&
    ((cual === 'original' && mira === 'dibujado') || (mira === 'dato' && (cual === 'original' || saleAhora)));
  return [
    caja(`modelo-${cual}-${id}`, pieza, [x, SUELO, z], [ancho, alto(0.3), FONDO_DE_MODELO], 'papel', {
      luz: saleAhora ? 0.4 : 0,
      impresos: hay ? [letra(`Modelo<${tipo}>`, cuerpoEn(z), [0.65, NOMBRE])] : [],
      ...SUBE,
    }),
    byte('tabla-de', 0, 8, 'aluminio', {
      luz: cual === 'original' && esEste && mira === 'su-tabla' ? 1 : 0,
      impresos: hay ? [letra('tabla', cuerpoEn(z) * 0.95)] : [],
    }),
    byte('dato', 8, bytes, material, {
      luz: conDato || (saleAhora && mira === 'copiar') ? 1 : 0,
      impresos: hay ? [letra(dato, cuerpoEn(z))] : [],
    }),
    ...(relleno === 0 ? [] : [byte('relleno', 8 + bytes, relleno, 'carton', { tono: -0.2 })]),
  ];
}

/* Las tablas ---------------------------------------------------------------------------------------- */

const SABE = ['destruir', 'copiar', 'pintar'] as const;

const tablas = ({ mira, cual }: Estado): readonly Solido[] =>
  TIPOS.flatMap(({ id, tipo, x, ancho, material }, i) => [
    caja(`tabla-${id}`, `tablas/${id}`, [x, SUELO, Z.tablas], [ancho, 0.2, FONDO_DE_TABLA], 'aluminio', SUBE),
    ...SABE.map((hace, fila) => {
      const z = Z.tablas + (fila - 1) * 1.6;
      return caja(`${hace}-${id}`, `tablas/${id}`, [x, SUELO + 0.2, z], [ancho - 0.3, 0.45, 1.5], material, {
        tono: fila === 1 ? -0.1 : 0,
        luz: mira === hace && cual === i ? 1 : 0,
        impresos: [letra(`${hace} ${tipo}`, 1.23)],
        ...SUBE,
      });
    }),
  ]);

/* Los hilos ----------------------------------------------------------------------------------------- */

const RADIO = 0.12;

/** De cada caja a lo suyo, y de ahí a su tabla. Brillan solo en su paso. */
function hilos(estado: Estado, cual: Lista): readonly Solido[] {
  const { copia, mira } = estado;
  // La copia viene del otro lado, así que sus hilos van al revés.
  const lado = cual === 'original' ? 1 : -1;
  return TIPOS.flatMap((suyo, i) => {
    const { id } = suyo;
    const hay = cual === 'original' || copia >= i + 2;
    const sale =
      cual === 'copia' && copia === i + 2 && estado.cual === i && (mira === 'copiar' || mira === 'dato');
    const esEste = cual === 'original' && estado.cual === i;
    const x = izquierdaDe(suyo) + 0.2;
    const { lista: zDeLista, modelo: z } = Z[cual];
    const pieza = (de: 'documento' | 'modelos'): string => (cual === 'original' ? `${de}/${id}` : de);
    const encimaDelModelo = SUELO + 0.8;
    const hasta: V3 = [x + 0.8, SUELO + 0.3, z + lado * 2.1];
    return [
      ...flecha(
        `lleva-${cual}-${id}`,
        pieza('documento'),
        // Los de la copia salen de abajo: desde arriba taparían el nombre de la lista.
        [xDeLaCaja(i), SUELO + (cual === 'original' ? ALTO_DE_CAJA : 0.4), zDeLista - lado * 1.25],
        hasta,
        { radio: RADIO, arco: 0.35, tendida: hay },
        { ...SUBE, luz: sale || (esEste && mira === 'caja') ? 1 : 0 },
      ),
      ...flecha(
        `usa-${cual}-${id}`,
        pieza('modelos'),
        [x, encimaDelModelo, z + BYTES - lado * 0.6],
        [x, SUELO + 0.65, Z.tablas + lado * 2],
        { radio: RADIO, arco: 0.8, tendida: hay },
        { ...SUBE, luz: esEste && mira === 'su-tabla' ? 1 : 0 },
      ),
    ];
  });
}

/* Todo junto ---------------------------------------------------------------------------------------- */

/** Lo que escribe el programa al dibujar el tercero. Hasta entonces, el sitio está vacío. */
const dibujado = ({ mira }: Estado): Solido => {
  const hay = mira === 'dibujado';
  return tarjeta(
    'dibujado',
    'modelos/circulo',
    [18.6, SUELO, Z.original.lista],
    {
      renglones: hay ? ['círculo de 3'] : [],
      cuerpo: 1.25,
      ancho: 12.6,
      fondo: 2.4,
      grosor: hay ? 0.7 : HUELLA,
      material: hay ? 'resina' : 'carton',
    },
    { luz: hay ? 1 : 0, ...SUBE },
  );
};

const suelo = (id: string, pieza: string, z: number, fondo: number, ancho = 51.2): Solido =>
  caja(id, pieza, [0, 0, z], [ancho, SUELO, fondo], 'carton');
const SUELOS = [
  suelo('suelo-de-doc', 'documento', Z.original.lista, 3.4),
  suelo('suelo-de-sus-modelos', 'modelos', Z.original.modelo, 4.9),
  suelo('suelo-de-las-tablas', 'tablas', Z.tablas, 5.5),
  suelo('suelo-de-los-copiados', 'modelos', Z.copia.modelo, 4.9),
  suelo('suelo-de-la-copia', 'documento', Z.copia.lista, 3.4),
];

const LISTAS = ['original', 'copia'] as const;
const todo = (estado: Estado): readonly Solido[] => [
  ...SUELOS,
  ...tablas(estado),
  ...LISTAS.flatMap((cual) => [
    ...lista(estado, cual),
    ...TIPOS.flatMap((_, i) => modelo(estado, cual, i)),
    ...hilos(estado, cual),
  ]),
  dibujado(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
