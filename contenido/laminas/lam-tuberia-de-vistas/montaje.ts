/**
 * Cada barra mete lo anterior en una caja nueva, y aquí son cajas de verdad: la de `transform_view` lleva dentro la de
 * `filter_view`, que lleva dentro la dirección de `v`. Quien pide está a la derecha y los números, delante. La ficha que
 * viaja lleva escrito lo que hay en ese momento: una pregunta al entrar y un número al salir.
 *
 * Dentro de cada caja está lo que guarda esa vista en la norma. Los iteradores, que son los que van y vienen, no se ven.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Guardado = 'filtro/debajo' | 'filtro/primero' | 'filtro/condicion' | 'cambio/funcion';
type Parada = 'bucle' | 'cambio/funcion' | 'filtro/condicion' | 'vector';

export interface Estado {
  readonly mira: 'bucle' | 'cambio' | 'filtro' | 'vector' | Guardado | null;
  /** Hasta dónde se ha construido: nada, la dirección, la caja del filtro o las dos. */
  readonly hecho: 0 | 1 | 2 | 3;
  /** Dónde está la ficha que viaja y qué lleva escrito. */
  readonly ficha: readonly [en: Parada, dice: string] | null;
  /** Ya se han leído el 1 y el 2. */
  readonly leido: boolean;
  /** El filtro se ha apuntado dónde empiezan los pares. */
  readonly apuntado: boolean;
}

const PIDE = '¿?';
const ENTERA = { hecho: 3, leido: false, apuntado: false } as const;
const LEIDO = { ...ENTERA, leido: true } as const;
const APUNTADO = { ...LEIDO, apuntado: true } as const;
const SIN_PEDIR = { ...ENTERA, ficha: null } as const;
export const REPOSO: Estado = { ...APUNTADO, mira: null, ficha: ['bucle', '4'] };
export const estadoDelPaso = pasosDe<Estado>({
  'pedir-uno': [
    { ...ENTERA, mira: 'bucle', ficha: ['bucle', PIDE] },
    { ...ENTERA, mira: 'cambio', ficha: ['cambio/funcion', PIDE] },
    { ...ENTERA, mira: 'filtro', ficha: ['filtro/condicion', PIDE] },
    { ...LEIDO, mira: 'vector', ficha: ['vector', '2'] },
    { ...LEIDO, mira: 'filtro/condicion', ficha: ['filtro/condicion', '2'] },
    { ...APUNTADO, mira: 'filtro/primero', ficha: ['filtro/condicion', '2'] },
    { ...APUNTADO, mira: 'cambio/funcion', ficha: ['cambio/funcion', '4'] },
    { ...APUNTADO, mira: 'bucle', ficha: ['bucle', '4'] },
  ],
  construir: [
    { ...SIN_PEDIR, mira: 'vector', hecho: 0 },
    { ...SIN_PEDIR, mira: 'filtro/debajo', hecho: 1 },
    { ...SIN_PEDIR, mira: 'filtro', hecho: 2 },
    { ...SIN_PEDIR, mira: 'cambio' },
    { ...SIN_PEDIR, mira: 'bucle' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que queda en la mesa de lo que aún no se ha construido. */
const HUELLA = 0.06;
const LETRA = 1.25;

/** Las dos cajas. Se construyen de dentro afuera, y la de dentro se apoya en el fondo de la otra. */
const CAJAS = {
  filtro: { x: -6.95, z: -5.6, ancho: 20.7, fondo: 7, desde: 2, nombre: 'filter_view', material: 'aluminio' },
  cambio: {
    x: -3.2,
    z: -4.5,
    ancho: 29.6,
    fondo: 10.6,
    desde: 3,
    nombre: 'transform_view',
    material: 'cobre',
  },
} as const;
type Caja = keyof typeof CAJAS;
const BORDE = 1.5;
const PARED = 0.3;
const pared = (cual: Caja, hecho: number): number => (hecho >= CAJAS[cual].desde ? PARED : HUELLA / 2);

/** Lo que guarda cada una. Las dos funciones llevan delante un sitio para la ficha que viaja. */
const GUARDADOS = {
  'filtro/debajo': { x: -13.05, z: -6.7, ancho: 7.1, fondo: 3.4, desde: 1 },
  'filtro/primero': { x: -5.9, z: -6.7, ancho: 6.4, fondo: 3.4, desde: 2 },
  'filtro/condicion': { x: 0.2, z: -5.6, ancho: 5, fondo: 5.6, desde: 2 },
  'cambio/funcion': { x: 7.35, z: -5.6, ancho: 7.1, fondo: 7, desde: 3 },
} as const;
const GUARDADO = 1.5;

const BUCLE = { x: 15.4, z: -5.6, ancho: 5.2, fondo: 7 } as const;
const NUMEROS = [1, 2, 3, 4, 5, 6] as const;
const NUMERO = { ancho: 3.4, paso: 3.5, fondo: 3 } as const;
const V = { x: -14.8, z: 6.4 } as const;
const xDelNumero = (n: number): number => V.x + 0.35 + n * NUMERO.paso;

/** Lo alto que está el fondo de dentro de cada caja. */
const fondoDe = (cual: Caja, hecho: number): number =>
  SUELO + pared('cambio', hecho) + (cual === 'filtro' ? pared('filtro', hecho) : 0);

/** Una caja abierta por arriba: el fondo y sus cuatro lados. */
function abierta(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [ancho, alto, fondo]: V3,
  { grosor, material, mas }: { grosor: number; material: Material; mas: Mas },
): readonly Solido[] {
  const lado = (cual: string, en: V3, mide: V3): Solido =>
    caja(`${id}-${cual}`, pieza, en, mide, material, mas);
  const enX = (ancho - grosor) / 2;
  const enZ = (fondo - grosor) / 2;
  return [
    lado('fondo', [x, y, z], [ancho - 2 * grosor, grosor, fondo - 2 * grosor]),
    lado('detras', [x, y, z - enZ], [ancho, alto, grosor]),
    lado('delante', [x, y, z + enZ], [ancho, alto, grosor]),
    lado('izquierda', [x - enX, y, z], [grosor, alto, fondo - 2 * grosor]),
    lado('derecha', [x + enX, y, z], [grosor, alto, fondo - 2 * grosor]),
  ];
}

function vista(cual: Caja, { mira, hecho }: Estado): readonly Solido[] {
  const { x, z, ancho, fondo, desde, nombre, material } = CAJAS[cual];
  const hay = hecho >= desde;
  const luz = mira === cual ? 1 : 0;
  const mas = { aparte: [0, cual === 'filtro' ? 3 : 0, 0], turno: 0.3 } as const;
  return [
    ...abierta(
      `caja-de-${cual}`,
      cual,
      [x, cual === 'cambio' ? SUELO : fondoDe('cambio', hecho), z],
      [ancho, hay ? BORDE : HUELLA, fondo],
      { grosor: pared(cual, hecho), material, mas: { luz: luz * 0.8, ...mas } },
    ),
    // El nombre va dentro, en la parte de delante, y asoma por encima del borde. El hilo del 2 pasa por su derecha.
    tarjeta(
      `nombre-de-${cual}`,
      cual,
      [-11.5, fondoDe(cual, hecho), z + fondo / 2 - PARED - 1.35],
      {
        renglones: hay ? [nombre] : [],
        cuerpo: 1.1,
        ancho: 10.9,
        fondo: 1.9,
        grosor: hay ? BORDE : HUELLA,
        material: hay ? 'papel' : 'carton',
      },
      { luz, ...mas },
    ),
  ];
}

function guardados({ mira, hecho, apuntado }: Estado): readonly Solido[] {
  const dicen: Readonly<Record<Guardado, readonly string[]>> = {
    'filtro/debajo': ['ref_view', '&v'],
    'filtro/primero': ['empieza', apuntado ? 'en el 2' : 'en ¿?'],
    'filtro/condicion': ['par'],
    'cambio/funcion': ['cuadrado'],
  };
  const suyo = (cual: Guardado): Solido => {
    const { x, z, ancho, fondo, desde } = GUARDADOS[cual];
    const hay = hecho >= desde;
    const renglones = dicen[cual];
    const de: Caja = cual === 'cambio/funcion' ? 'cambio' : 'filtro';
    // En las funciones el nombre va arriba, y delante queda el sitio de la ficha.
    const enZ = fondo > 4 ? 1.3 - fondo / 2 : 0;
    return caja(
      cual,
      cual,
      [x, fondoDe(de, hecho), z],
      [ancho, hay ? GUARDADO : HUELLA, fondo],
      hay ? 'papel' : 'carton',
      {
        impresos: hay
          ? renglones.map((uno, i) =>
              letra(uno, LETRA, [0, enZ + (i - (renglones.length - 1) / 2) * 1.25 * LETRA]),
            )
          : [],
        luz: mira === cual ? 1 : 0,
        aparte: [0, cual === 'cambio/funcion' ? 1.5 : 5, 0],
        turno: 0.3,
      },
    );
  };
  return [suyo('filtro/debajo'), suyo('filtro/primero'), suyo('filtro/condicion'), suyo('cambio/funcion')];
}

function vector({ mira, leido }: Estado): readonly Solido[] {
  const entero = mira === 'vector' && !leido;
  return [
    tarjeta(
      'v',
      'vector',
      [V.x, SUELO, V.z],
      { renglones: ['v'], cuerpo: 1.7, ancho: 3.4, fondo: NUMERO.fondo, grosor: 0.6, material: 'aluminio' },
      { luz: entero ? 1 : 0 },
    ),
    // Del 3 en adelante no los ha mirado nadie, y siguen al ras.
    ...NUMEROS.map((n) => {
      const mirado = leido && n <= 2;
      const pasa = mirado && n % 2 === 0;
      return caja(
        `numero-${String(n)}`,
        'vector',
        [xDelNumero(n), SUELO, V.z],
        [NUMERO.ancho, pasa ? 1.8 : 1, NUMERO.fondo],
        pasa ? 'cobre' : 'papel',
        {
          impresos: [letra(String(n), 1.7)],
          tono: mirado && !pasa ? -0.4 : 0,
          luz: entero ? 0.7 : mira === 'vector' && mirado ? 1 : 0,
          aparte: [0, 1.4, 0],
          turno: 0.9,
        },
      );
    }),
  ];
}

const DELANTE = 1.9;
/** Dónde se para la ficha, y cómo se aparta lo que tiene debajo, que se la lleva puesta. */
const PARADAS: Readonly<Record<Parada, { readonly en: V3; readonly mas: Mas }>> = {
  bucle: { en: [BUCLE.x, SUELO + GUARDADO, BUCLE.z + DELANTE], mas: { aparte: [2, 0, 0], turno: 0.6 } },
  'cambio/funcion': {
    en: [GUARDADOS['cambio/funcion'].x, fondoDe('cambio', 3) + GUARDADO, -5.6 + DELANTE],
    mas: { aparte: [0, 1.5, 0], turno: 0.3 },
  },
  'filtro/condicion': {
    en: [GUARDADOS['filtro/condicion'].x, fondoDe('filtro', 3) + GUARDADO, -5.6 + 1.4],
    mas: { aparte: [0, 5, 0], turno: 0.3 },
  },
  // Entre las cajas y el número que se ha leído.
  vector: { en: [xDelNumero(2), 0, V.z - 3.5], mas: {} },
};

function quienPide({ mira, ficha }: Estado): readonly Solido[] {
  const [en, dice] = ficha ?? ['bucle', ''];
  return [
    caja('bucle', 'bucle', [BUCLE.x, SUELO, BUCLE.z], [BUCLE.ancho, GUARDADO, BUCLE.fondo], 'resina', {
      impresos: [letra('for', 1.5, [0, 1.5 - BUCLE.fondo / 2], { tinta: 'claro' })],
      luz: mira === 'bucle' ? 0.8 : 0,
      aparte: [2, 0, 0],
      turno: 0.6,
    }),
    // Sin haber pedido nada no hay ficha, solo su sitio.
    tarjeta(
      'ficha',
      'bucle',
      PARADAS[en].en,
      {
        renglones: dice === '' ? [] : [dice],
        cuerpo: 1.6,
        ancho: 3.4,
        fondo: 2.3,
        grosor: ficha ? 0.5 : HUELLA,
        material: 'oro',
      },
      { luz: ficha === null ? 0 : 0.6, ...PARADAS[en].mas },
    ),
  ];
}

const flechas = ({ mira, hecho, apuntado }: Estado): readonly Solido[] => [
  ...flecha(
    'hacia-v',
    'filtro/debajo',
    [-15.8, fondoDe('filtro', hecho) + GUARDADO, -5.6],
    [V.x, SUELO + 0.6, V.z - 1.25],
    { radio: 0.13, arco: 1.2, tendida: hecho >= 1 },
    { luz: hecho >= 1 ? (mira === 'filtro/debajo' ? 1 : 0.3) : 0, aparte: [0, 5, 0], turno: 0.3 },
  ),
  ...flecha(
    'hacia-el-primero',
    'filtro/primero',
    [-4.3, fondoDe('filtro', hecho) + GUARDADO, -5.05],
    [xDelNumero(2) + 1.2, SUELO + 1.8, V.z - 1],
    { radio: 0.13, arco: 1.2, tendida: apuntado },
    { luz: apuntado ? (mira === 'filtro/primero' ? 1 : 0.3) : 0, aparte: [0, 5, 0], turno: 0.3 },
  ),
];

const SUELOS = [
  bandeja('suelo-del-vector', 'vector', vector({ ...REPOSO, mira: null }), { margen: 0.4, grosor: SUELO }),
  caja('suelo-de-las-cajas', 'cambio', [CAJAS.cambio.x, 0, CAJAS.cambio.z], [30.4, SUELO, 11.4], 'carton'),
  caja('suelo-del-bucle', 'bucle', [BUCLE.x, 0, BUCLE.z], [6, SUELO, 7.8], 'carton', {
    aparte: [2, 0, 0],
    turno: 0.6,
  }),
];

const todo = (estado: Estado): readonly Solido[] => [
  ...SUELOS,
  ...vista('cambio', estado),
  ...vista('filtro', estado),
  ...guardados(estado),
  ...vector(estado),
  ...quienPide(estado),
  ...flechas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
