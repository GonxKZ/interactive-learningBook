/**
 * Un terreno por capas. Cada fila es una idea y cada columna, una edición de C++, con su material. Una novedad se pone encima
 * de aquellas en las que se apoya, y en su costado se ve de qué ediciones son. La que empieza algo nuevo está en el suelo.
 *
 * Los cables unen las que son de ideas distintas. En los recorridos el terreno se ve como estaba cuando salió cada edición: lo
 * que faltaba por llegar es solo una marca en el suelo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Cada edición, con lo que mide su columna, que es lo que ocupa el nombre más largo de los suyos. */
const EDICIONES = [
  { ano: 11, material: 'cobre', tono: 0, ancho: 7.5 },
  { ano: 14, material: 'oro', tono: 0, ancho: 7.4 },
  { ano: 17, material: 'ceramica', tono: -0.4, ancho: 7.7 },
  { ano: 20, material: 'laca', tono: 0, ancho: 7.4 },
  { ano: 23, material: 'tungsteno', tono: 0, ancho: 9.6 },
  { ano: 26, material: 'papel', tono: 0, ancho: 6.8 },
] as const satisfies readonly {
  readonly ano: number;
  readonly material: Material;
  readonly tono: number;
  readonly ancho: number;
}[];
type Ano = (typeof EDICIONES)[number]['ano'];

interface Novedad {
  readonly id: string;
  readonly ano: Ano;
  readonly dice: string;
  /** Aquella en la que se apoya, si es de la misma fila. */
  readonly sobre?: string;
  readonly letra?: Impreso['letra'];
}
interface Idea {
  readonly id: string;
  readonly nombre: string;
  readonly novedades: readonly Novedad[];
}
/** De atrás adelante. Las que están unidas por un cable van una al lado de la otra. */
const IDEAS: readonly Idea[] = [
  {
    id: 'deducir',
    nombre: 'deducir',
    novedades: [
      { id: 'auto', ano: 11, dice: 'auto' },
      { id: 'clases', ano: 17, dice: 'vector{1}', sobre: 'auto' },
      { id: 'objeto', ano: 23, dice: 'this auto', sobre: 'clases' },
    ],
  },
  {
    id: 'llamar',
    nombre: 'llamar',
    novedades: [
      { id: 'lambdas', ano: 11, dice: '[](int)' },
      { id: 'genericas', ano: 14, dice: '[](auto)', sobre: 'lambdas' },
      { id: 'corutinas', ano: 20, dice: 'co_yield' },
    ],
  },
  {
    id: 'recorrer',
    nombre: 'recorrer',
    novedades: [
      { id: 'for', ano: 11, dice: 'for (x:v)' },
      { id: 'rangos', ano: 20, dice: 'sort(v)', sobre: 'for' },
      { id: 'a-contenedor', ano: 23, dice: 'ranges::to', sobre: 'rangos' },
    ],
  },
  {
    id: 'plantillas',
    nombre: 'plantillas',
    novedades: [
      { id: 'paquetes', ano: 11, dice: 'Ts... ts' },
      { id: 'conceptos', ano: 20, dice: 'concept' },
      { id: 'indice', ano: 26, dice: 'ts...[0]', sobre: 'paquetes' },
    ],
  },
  {
    id: 'compilar',
    nombre: 'al compilar',
    novedades: [
      { id: 'constexpr', ano: 11, dice: 'constexpr' },
      { id: 'bucles', ano: 14, dice: 'con bucles', sobre: 'constexpr', letra: 'interfaz' },
      { id: 'consteval', ano: 20, dice: 'consteval', sobre: 'bucles' },
      { id: 'if-consteval', ano: 23, dice: 'if consteval', sobre: 'consteval' },
      { id: 'reflexion', ano: 26, dice: 'reflexión', sobre: 'consteval', letra: 'interfaz' },
    ],
  },
  {
    id: 'escribir',
    nombre: 'escribir',
    novedades: [
      { id: 'format', ano: 20, dice: 'format' },
      { id: 'print', ano: 23, dice: 'print', sobre: 'format' },
    ],
  },
  {
    id: 'repartir',
    nombre: 'repartir',
    novedades: [
      { id: 'modulos', ano: 20, dice: 'module' },
      { id: 'import-std', ano: 23, dice: 'import std', sobre: 'modulos' },
    ],
  },
  {
    id: 'fallar',
    nombre: 'fallar',
    novedades: [
      { id: 'variant', ano: 17, dice: 'variant' },
      { id: 'expected', ano: 23, dice: 'expected', sobre: 'variant' },
      { id: 'contratos', ano: 26, dice: 'pre post', sobre: 'expected' },
    ],
  },
];

export interface Estado {
  readonly mira?: string;
  /** La última edición que ha salido. */
  readonly hasta: Ano;
}
export const REPOSO: Estado = { hasta: 26 };
export const estadoDelPaso = pasosDe<Estado>({
  'la-misma-idea': [
    { mira: 'compilar/constexpr', hasta: 11 },
    { mira: 'compilar/bucles', hasta: 14 },
    { mira: 'compilar/consteval', hasta: 20 },
    { mira: 'compilar/if-consteval', hasta: 23 },
    { mira: 'compilar/reflexion', hasta: 26 },
  ],
  'las-cuatro': [
    { mira: 'plantillas/conceptos', hasta: 20 },
    { mira: 'recorrer/rangos', hasta: 20 },
    { mira: 'llamar/corutinas', hasta: 20 },
    { mira: 'repartir/modulos', hasta: 20 },
  ],
  'una-llamada': [
    { mira: 'deducir/auto', hasta: 11 },
    { mira: 'deducir/clases', hasta: 17 },
    { mira: 'deducir/objeto', hasta: 23 },
    { mira: 'llamar/lambdas', hasta: 23 },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* El terreno ---------------------------------------------------------------------------------------- */

const SUELO = 0.4;
const FRANJA = 0.2;
const CAPA = 0.42;
const HUELLA = 0.05;
const FILA = { paso: 2.85, fondo: 2.15 } as const;
const JUNTA = 0.4;
const NOMBRES = 8.9;

const ANCHO = NOMBRES + EDICIONES.reduce((suma, { ancho }) => suma + ancho + JUNTA, 0);
/** Dónde empieza cada columna, contando desde la izquierda. */
const X = new Map<Ano, number>(
  EDICIONES.map(({ ano, ancho }, i) => [
    ano,
    -ANCHO / 2 +
      NOMBRES +
      EDICIONES.slice(0, i).reduce((suma, una) => suma + una.ancho + JUNTA, JUNTA) +
      ancho / 2,
  ]),
);
const xDe = (ano: Ano): number => X.get(ano) ?? 0;
const deEdicion = (ano: Ano): (typeof EDICIONES)[number] =>
  EDICIONES.find((una) => una.ano === ano) ?? EDICIONES[0];

/** La fila de los años está detrás de todas. */
const zDeFila = (fila: number): number => (fila - (IDEAS.length - 1) / 2) * FILA.paso + 1.3;
/** Lo de más lejos, con la letra algo más grande. */
const cuerpoEn = (fila: number): number => 1.38 + 0.025 * (IDEAS.length - 1 - fila);

const APARTE: Mas = { aparte: [0, 1.2, 0], turno: 0.2 };
const luzSi = (cierto: boolean, cuanta = 1): number => (cierto ? cuanta : 0);
/** La letra, un poco a la izquierda: la de al lado es más alta y taparía el final. */
const A_UN_LADO = -0.25;

/** Aquellas en las que se apoya, desde la primera, y ella encima. */
function capasDe({ novedades }: Idea, una: Novedad): readonly Novedad[] {
  const debajo = novedades.find(({ id }) => id === una.sobre);
  return debajo === undefined ? [una] : [...capasDe({ id: '', nombre: '', novedades }, debajo), una];
}

function pila(idea: Idea, una: Novedad, fila: number, { mira, hasta }: Estado): readonly Solido[] {
  const pieza = `${idea.id}/${una.id}`;
  const { ancho } = deEdicion(una.ano);
  const [x, y, z] = [xDe(una.ano), SUELO + FRANJA, zDeFila(fila)];
  if (una.ano > hasta) return [caja(`${pieza}-0`, pieza, [x, y, z], [ancho, HUELLA, FILA.fondo], 'carton')];
  const capas = capasDe(idea, una);
  return capas.map((capa, nivel) =>
    caja(
      `${pieza}-${String(nivel)}`,
      pieza,
      [x, y + nivel * CAPA, z],
      [ancho, CAPA, FILA.fondo],
      deEdicion(capa.ano).material,
      {
        ...APARTE,
        tono: deEdicion(capa.ano).tono,
        ...(capa === una && {
          luz: luzSi(mira === pieza),
          impresos: [letra(una.dice, cuerpoEn(fila), [A_UN_LADO, 0], { letra: una.letra ?? 'codigo' })],
        }),
      },
    ),
  );
}

const terreno = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, -0.15], [ANCHO + 1.2, SUELO, IDEAS.length * FILA.paso + 3.9], 'carton'),
  ...EDICIONES.map(({ ano, material, tono, ancho }) => {
    const ya = ano <= estado.hasta;
    return caja(
      `edicion-${String(ano)}`,
      null,
      [xDe(ano), SUELO, zDeFila(-1) - 0.25],
      [ancho, ya ? 1 : HUELLA, 2.1],
      ya ? material : 'carton',
      {
        ...APARTE,
        tono: ya ? tono : 0,
        luz: luzSi(estado.mira !== undefined && ano === estado.hasta, 0.5),
        impresos: ya ? [letra(`C++${String(ano)}`, 1.75)] : [],
      },
    );
  }),
  ...IDEAS.flatMap((idea, fila) => [
    caja(`franja-${idea.id}`, null, [0, SUELO, zDeFila(fila)], [ANCHO, FRANJA, FILA.fondo + 0.35], 'carton', {
      tono: -0.12,
    }),
    caja(
      `nombre-${idea.id}`,
      idea.id,
      [-ANCHO / 2 + NOMBRES / 2, SUELO + FRANJA, zDeFila(fila)],
      [NOMBRES - 0.3, 0.3, FILA.fondo],
      'resina',
      {
        ...APARTE,
        impresos: [letra(idea.nombre, cuerpoEn(fila), [2 * A_UN_LADO, 0], { letra: 'interfaz' })],
      },
    ),
    ...idea.novedades.flatMap((una) => pila(idea, una, fila, estado)),
  ]),
];

/* Los cables ----------------------------------------------------------------------------------------- */

/** De la que hace falta a la que la usa. */
const CABLES = [
  { de: 'deducir/objeto', a: 'llamar/lambdas' },
  { de: 'llamar/corutinas', a: 'recorrer/a-contenedor' },
  { de: 'plantillas/conceptos', a: 'recorrer/rangos' },
  { de: 'compilar/consteval', a: 'escribir/format' },
] as const;

interface Puesta {
  readonly ano: Ano;
  readonly fila: number;
  readonly alto: number;
}
const PUESTAS = new Map<string, Puesta>(
  IDEAS.flatMap((idea, fila) =>
    idea.novedades.map((una): [string, Puesta] => [
      `${idea.id}/${una.id}`,
      { ano: una.ano, fila, alto: SUELO + FRANJA + capasDe(idea, una).length * CAPA },
    ]),
  ),
);

function cables({ mira, hasta }: Estado): readonly Solido[] {
  return CABLES.flatMap(({ de, a }) => {
    const [desde, hacia] = [PUESTAS.get(de), PUESTAS.get(a)];
    if (desde === undefined || hacia === undefined) return [];
    const lado = Math.sign(hacia.fila - desde.fila);
    const borde = FILA.fondo / 2;
    /** Hacia la otra, si no está justo enfrente. */
    const corre = Math.sign(xDe(hacia.ano) - xDe(desde.ano)) * 2.6;
    /** De la que está detrás se coge por su costado, que es lo que se ve, y así no tapa lo que lleva escrito. */
    const punta = ({ ano, fila, alto }: Puesta, delante: boolean, x: number): V3 =>
      delante
        ? [xDe(ano) + x, alto - CAPA / 2, zDeFila(fila) + borde + 0.1]
        : [xDe(ano) + x, alto, zDeFila(fila) - borde + 0.12];
    const sale = punta(desde, lado > 0, corre);
    const llega = punta(hacia, lado < 0, -corre);
    return flecha(
      `cable-${de}`,
      a,
      sale,
      llega,
      {
        radio: 0.13,
        arco: 0.1,
        material: 'resina',
        tendida: desde.ano <= hasta && hacia.ano <= hasta,
      },
      { ...APARTE, luz: luzSi(mira === a) },
    );
  });
}

const todo = (estado: Estado): readonly Solido[] => [...terreno(estado), ...cables(estado)];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
