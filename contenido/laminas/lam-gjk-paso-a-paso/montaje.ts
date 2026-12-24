/**
 * El mismo hueco, dibujado dos veces. A la izquierda están el triángulo y el rombo, con una flecha del uno al otro. A la
 * derecha está su resta, con esa flecha puesta desde el origen. Las dos miden y apuntan siempre igual.
 *
 * La regla es cómo se pide una esquina: se pone de través en el punto más próximo y se empuja hacia el origen hasta la
 * última, que se marca con una chincheta. Al final ya está pegada a la resta y no puede avanzar. Delante va quedando una
 * tira por vuelta, cortada a lo que medía la flecha.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { escritor } from '#dominio/texto/numeros.ts';

export type Punto = readonly [x: number, y: number];

/** En el orden del programa del capítulo, que empieza por la primera de cada una. */
export const TRIANGULO = [
  [0, 0],
  [3, 0],
  [1, 3],
] as const satisfies readonly Punto[];
export const ROMBO = [
  [4, 1],
  [5, 2],
  [4, 3],
  [3, 2],
] as const satisfies readonly Punto[];

const mas = ([ax, ay]: Punto, [bx, by]: Punto, veces = 1): Punto => [ax + bx * veces, ay + by * veces];
const resta = (a: Punto, b: Punto): Punto => mas(a, b, -1);
export const escalar = ([ax, ay]: Punto, [bx, by]: Punto): number => ax * bx + ay * by;
/** La esquina que más avanza hacia allí. */
const apoyo = (forma: readonly [Punto, ...Punto[]], hacia: Punto): Punto =>
  forma.reduce((mejor, esquina) => (escalar(esquina, hacia) > escalar(mejor, hacia) ? esquina : mejor));

/** Un punto del triángulo, otro del rombo y la flecha que va del primero al segundo. */
export interface Pareja {
  readonly delTriangulo: Punto;
  readonly delRombo: Punto;
  readonly flecha: Punto;
}
/** Dos esquinas. `ficha` es cuándo se pidieron, desde 1. */
interface Pedida extends Pareja {
  readonly ficha: number;
}
export interface Vuelta {
  /** Las esquinas que siguen haciendo falta. */
  readonly guardadas: readonly Pedida[];
  /** Los dos puntos más cercanos que se conocen. */
  readonly cerca: Pareja;
  /** La que se pide después. En la última vuelta no avanza nada. */
  readonly pide: Pedida;
}

const pedir = (ficha: number, delTriangulo: Punto, delRombo: Punto): Pedida => ({
  ficha,
  delTriangulo,
  delRombo,
  flecha: resta(delRombo, delTriangulo),
});
export const distancia = ({ flecha: [x, y] }: Pareja): number => Math.hypot(x, y);

/** Lo más cerca del origen que se llega entre dos esquinas de la resta, y cuáles hacen falta para llegar. */
function entre(a: Pedida, b: Pedida): Pick<Vuelta, 'guardadas' | 'cerca'> {
  const lado = resta(b.flecha, a.flecha);
  const largo = escalar(lado, lado);
  const parte = largo === 0 ? 0 : Math.min(1, Math.max(0, -escalar(a.flecha, lado) / largo));
  const mezcla = (cual: keyof Pareja): Punto => mas(a[cual], resta(b[cual], a[cual]), parte);
  return {
    guardadas: parte === 0 ? [a] : parte === 1 ? [b] : [a, b],
    cerca: {
      delTriangulo: mezcla('delTriangulo'),
      delRombo: mezcla('delRombo'),
      flecha: mezcla('flecha'),
    },
  };
}

/** El método del capítulo, vuelta a vuelta. Las formas no se tocan, así que el origen nunca queda dentro. */
function gjk(): readonly [Vuelta, ...Vuelta[]] {
  const primera = pedir(1, TRIANGULO[0], ROMBO[0]);
  const otra = (guardadas: readonly Pedida[], ficha: number): readonly [Vuelta, ...Vuelta[]] => {
    const mejor = guardadas
      .flatMap((a, i) => guardadas.slice(i + 1).map((b) => entre(a, b)))
      .reduce(
        (una, dos) => (distancia(dos.cerca) < distancia(una.cerca) ? dos : una),
        entre(primera, primera),
      );
    const hacia = resta([0, 0], mejor.cerca.flecha);
    const pide = pedir(ficha, apoyo(TRIANGULO, mejor.cerca.flecha), apoyo(ROMBO, hacia));
    const vuelta = { ...mejor, pide };
    const avanza = escalar(resta(pide.flecha, mejor.cerca.flecha), hacia) > 1e-12;
    return avanza ? [vuelta, ...otra([...mejor.guardadas, pide], ficha + 1)] : [vuelta];
  };
  return otra([primera], 2);
}
export const VUELTAS = gjk();

export interface Estado {
  /** La última que se ha acabado, desde 0. */
  readonly vuelta: number;
  /** Se está pidiendo la esquina siguiente. */
  readonly pide?: boolean;
  /** Se acaban de coger las dos primeras y todavía no se han restado. */
  readonly empieza?: boolean;
  readonly acaba?: boolean;
}
const ULTIMA = VUELTAS.length - 1;
export const REPOSO: Estado = { vuelta: ULTIMA, acaba: true };

export const estadoDelPaso = pasosDe<Estado>({
  'cuatro-vueltas': [
    { vuelta: 0, empieza: true },
    { vuelta: 0 },
    { vuelta: 0, pide: true },
    { vuelta: 1 },
    { vuelta: 1, pide: true },
    { vuelta: 2 },
    { vuelta: 2, pide: true },
    { vuelta: 3 },
    REPOSO,
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que mide un paso de la cuadrícula. */
const U = 4;
const SUELO = 0.4;
const LOSA = 0.6;
/** La cara de arriba de las formas. */
const ENCIMA = SUELO + LOSA;
/** A qué altura va la flecha de la resta: por encima de la regla. */
const EN_ALTO = 1.95;
/** Una chincheta de cabeza plana, más alta que la flecha, para que no le tape el número. */
const CHINCHETA = { cabeza: 0.54 * U, grueso: 0.3, aguja: 0.3, alto: EN_ALTO + 0.5 - ENCIMA } as const;
const REGLA = { largo: 5.6 * U, alto: 1.1, grueso: 0.12 * U } as const;

interface Tablero {
  readonly id: string;
  /** Dónde cae su (0, 0), en la mesa. */
  readonly origen: Punto;
  readonly desde: Punto;
  readonly hasta: Punto;
}
const MUNDO: Tablero = {
  id: 'mundo',
  origen: [-6.25 * U, 0.525 * U],
  desde: [-0.65, -0.75],
  hasta: [5.65, 3.95],
};
const RESTA: Tablero = {
  id: 'plano-de-la-resta',
  origen: [1.35 * U, 0.575 * U],
  desde: [-1.6, -2.85],
  hasta: [5.5, 4],
};
const en = ({ origen: [x0, z0] }: Tablero, [x, y]: Punto, alto = SUELO): V3 => [x0 + x * U, alto, z0 - y * U];

/** El papel de los tableros y de la bandeja. */
const PAPEL = { material: 'papel', tono: 0.1 } as const;
/** Letra en el tablero, con un poco de papel debajo para que no la cruce la cuadrícula. */
const letrero = (
  id: string,
  pieza: string | null,
  donde: V3,
  texto: string,
  { cuerpo = 0.36 * U, margen = 0.4 } = {},
): Solido =>
  caja(id, pieza, donde, [(texto.length * 0.6 + margen) * cuerpo, 0.03, 1.2 * cuerpo], PAPEL.material, {
    tono: PAPEL.tono,
    impresos: [letra(texto, cuerpo)],
  });

function tablero(cual: Tablero): readonly Solido[] {
  const { id, desde, hasta } = cual;
  const medio = mas(desde, resta(hasta, desde), 0.5);
  const [ancho, fondo] = resta(hasta, desde);
  const rayas = (eje: 0 | 1): readonly number[] =>
    Array.from(
      { length: Math.floor(hasta[eje]) - Math.ceil(desde[eje]) + 1 },
      (_, i) => Math.ceil(desde[eje]) + i,
    );
  const raya = { tono: -0.3 } as const;
  return [
    caja(id, null, en(cual, medio, 0), [ancho * U, SUELO, fondo * U], PAPEL.material, { tono: PAPEL.tono }),
    ...rayas(0).map((x) =>
      caja(
        `${id}/x${String(x)}`,
        null,
        en(cual, [x, medio[1]]),
        [0.08, 0.02, fondo * U - 0.4],
        'papel',
        raya,
      ),
    ),
    ...rayas(1).map((y) =>
      caja(
        `${id}/y${String(y)}`,
        null,
        en(cual, [medio[0], y]),
        [ancho * U - 0.4, 0.02, 0.08],
        'papel',
        raya,
      ),
    ),
  ];
}

const losa = (
  id: string,
  pieza: string,
  cual: Tablero,
  esquinas: readonly Punto[],
  material: Material,
  mas: Mas = {},
): Solido => ({
  id,
  pieza,
  forma: 'hoja',
  en: en(cual, [0, 0], SUELO + 0.03),
  material,
  grosor: LOSA - 0.03,
  hoja: { contorno: esquinas.map(([x, y]) => [x * U, -y * U] as const) },
  ...mas,
});

const bola = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  diametro: number,
  mas: Mas & { readonly material?: Material } = {},
): Solido => ({
  id,
  pieza,
  forma: 'esfera',
  en: [x, y - diametro / 2, z],
  mide: [diametro, diametro, diametro],
  material: 'cobre',
  ...mas,
});

const entero = escritor({ maximumFractionDigits: 0 });
const decimal = escritor({ maximumFractionDigits: 3 });
const sitio = ([x, y]: Punto): string => `(${entero(x)}, ${entero(y)})`;
const igual = (uno: Punto, otro: Punto): boolean => uno[0] === otro[0] && uno[1] === otro[1];

/** Dónde se escribe el sitio de cada esquina que se usa, para no quedar debajo de una losa ni de una flecha. */
const AL_LADO: readonly (readonly [esquina: Punto, donde: Punto])[] = [
  [TRIANGULO[0], [0.3, -0.42]],
  [TRIANGULO[1], [3.2, -0.42]],
  [TRIANGULO[2], [0.75, 3.5]],
  [ROMBO[0], [3.95, 0.4]],
  [ROMBO[3], [2.75, 3.1]],
];
const suSitio = (esquina: Punto): readonly Solido[] =>
  AL_LADO.flatMap(([suya, donde]) =>
    igual(suya, esquina)
      ? [letrero(`sitio-de-${sitio(esquina)}`, null, en(MUNDO, donde), sitio(esquina), { cuerpo: 0.4 * U })]
      : [],
  );

/** La flecha de la que se habla en los dos tableros. Es lo único encendido. */
const LUZ = 0.45;

function lasFormas({ vuelta, pide = false, empieza = false, acaba = false }: Estado): readonly Solido[] {
  const actual = VUELTAS[vuelta];
  if (actual === undefined) return [];
  const { cerca, pide: pedida } = actual;
  const usadas = pide ? pedida : empieza || vuelta === 0 ? cerca : null;
  const arriba = ENCIMA + 0.4;
  const [de, a] = [en(MUNDO, cerca.delTriangulo, arriba), en(MUNDO, cerca.delRombo, arriba)];
  return [
    ...tablero(MUNDO),
    ...(usadas === null ? [] : [...suSitio(usadas.delTriangulo), ...suSitio(usadas.delRombo)]),
    ...(acaba ? suSitio(cerca.delRombo) : []),
    losa('triangulo', 'triangulo', MUNDO, TRIANGULO.toReversed(), 'laca', { tono: 0.3 }),
    losa('rombo', 'rombo', MUNDO, ROMBO.toReversed(), 'oro'),
    bola('respuesta/en-el-triangulo', 'respuesta', de, 0.8, { luz: LUZ }),
    ...flecha('respuesta/entre', 'respuesta', de, a, { radio: 0.2, arco: 0 }, { luz: LUZ }),
    // Sin pieza: con ella, al hablar de la regla habría que encuadrar los dos tableros.
    ...flecha(
      'pedida/en-las-formas',
      null,
      en(MUNDO, pedida.delTriangulo, arriba),
      en(MUNDO, pedida.delRombo, arriba),
      { radio: 0.12, arco: 0, tendida: pide, material: 'tungsteno' },
      { luz: 0 },
    ),
  ];
}

export const RESTAS: readonly Punto[] = ROMBO.flatMap((r) => TRIANGULO.map((t) => resta(r, t)));
/** Las que quedan por fuera, en el sentido de las agujas del reloj. */
export const POR_FUERA: readonly Punto[] = [
  [0, 2],
  [1, 3],
  [4, 3],
  [5, 2],
  [4, -1],
  [3, -2],
  [2, -1],
];

/** La resta se retira hacia quien mira, y queda a la vista lo único que guarda el programa. */
const SE_RETIRA = { aparte: [0, -SUELO, 6.6 * U], turno: 0 } as const;
const BAJA = { aparte: [0, -LOSA, 0], turno: 0.5 } as const;

/** Dónde está la regla: la recta que toca esa esquina, y en ella, el punto que cae enfrente del origen. */
export function reglaEn(cerca: Punto, toca: Punto): { frente: Punto; alLargo: Punto; hacia: Punto } {
  const largo = Math.hypot(...cerca);
  const hacia: Punto = [-cerca[0] / largo, -cerca[1] / largo];
  return { hacia, alLargo: [-hacia[1], hacia[0]], frente: mas([0, 0], hacia, escalar(toca, hacia)) };
}

function laRegla({ vuelta, pide = false }: Estado): readonly Solido[] {
  const actual = VUELTAS[vuelta];
  if (actual === undefined) return [];
  const { cerca, pide: pedida } = actual;
  const { hacia, alLargo, frente } = reglaEn(cerca.flecha, pide ? pedida.flecha : cerca.flecha);
  // Por delante de las chinchetas, sin pisar las agujas.
  const linea = mas(frente, hacia, (CHINCHETA.aguja + REGLA.grueso) / 2 / U);
  const alcance = POR_FUERA.map((esquina) => escalar(esquina, alLargo));
  const centro = mas(linea, alLargo, (Math.min(...alcance) + Math.max(...alcance)) / 2);
  const giro: V3 = [0, (Math.atan2(alLargo[1], alLargo[0]) * 180) / Math.PI, 0];
  const avanza = pide ? escalar(resta(pedida.flecha, cerca.flecha), hacia) : 0;
  const punta = mas(mas(linea, alLargo, 0.6), hacia, REGLA.grueso / 2 / U);
  return [
    caja('regla', 'apoyo', en(RESTA, centro), [REGLA.largo, REGLA.alto, REGLA.grueso], 'carton', {
      giro,
      tono: -0.45,
    }),
    // Por dónde han pasado sus dos puntas desde el punto más próximo hasta aquí.
    ...(pide ? [-1, 1] : []).map((lado): Solido => {
      const extremo = mas(centro, alLargo, (lado * REGLA.largo) / 2 / U);
      return {
        id: `regla/rastro${String(lado)}`,
        pieza: 'apoyo',
        forma: 'hilo',
        en: en(RESTA, mas(extremo, hacia, -avanza), SUELO + 0.12),
        hasta: en(RESTA, extremo, SUELO + 0.12),
        radio: 0.09,
        material: 'carton',
        tono: -0.6,
      };
    }),
    {
      id: 'direccion',
      pieza: 'direccion',
      forma: 'hoja',
      en: en(RESTA, punta, ENCIMA + 0.02),
      giro,
      material: 'carton',
      tono: -0.6,
      grosor: 0.35,
      // El lado de arriba está pegado a la regla.
      hoja: {
        contorno: (
          [
            [-0.07, 0],
            [0.07, 0],
            [0.07, 0.42],
            [0.2, 0.42],
            [0, 0.8],
            [-0.2, 0.42],
            [-0.07, 0.42],
          ] as const
        ).map(([x, z]) => [x * U, z * U] as const),
      },
    },
  ];
}

function laResta({ vuelta, pide = false, empieza = false }: Estado): readonly Solido[] {
  const actual = VUELTAS[vuelta];
  if (actual === undefined) return [];
  const { cerca, guardadas, pide: pedida } = actual;
  const ahora = pide ? [...guardadas, pedida] : guardadas;
  const todas = VUELTAS.slice(0, vuelta).map((una) => una.pide);
  const pedidas = [...VUELTAS[0].guardadas, ...todas, ...(pide ? [pedida] : [])];
  const origen = en(RESTA, [0, 0], EN_ALTO);
  return [
    ...tablero(RESTA),
    losa('resta', 'resta', RESTA, POR_FUERA, 'estaño', { tono: 0.1, ...SE_RETIRA }),
    ...RESTAS.map((punto, i) =>
      bola(`resta/${String(i)}`, 'resta', en(RESTA, punto, ENCIMA), 0.8, {
        material: 'tungsteno',
        ...SE_RETIRA,
      }),
    ),
    {
      id: 'origen',
      pieza: 'origen',
      forma: 'cilindro',
      en: en(RESTA, [0, 0]),
      mide: [0.8, EN_ALTO - SUELO, 0.8],
      material: 'tungsteno',
    },
    bola('origen/cabeza', 'origen', origen, 1.1, { material: 'tungsteno' }),
    // Colgado del poste, a la altura de las chinchetas: en el tablero le pasaría la regla por encima.
    caja(
      'origen/nombre',
      'origen',
      en(RESTA, [-0.83, 0], EN_ALTO - CHINCHETA.grueso / 2),
      [1.42 * U, CHINCHETA.grueso, 0.46 * U],
      'papel',
      { tono: 0.6, impresos: [letra('origen', 0.36 * U)] },
    ),
    ...(empieza ? [] : pedidas).flatMap(({ ficha, flecha: punto }): readonly Solido[] => {
      const sirve = ahora.some((una) => una.ficha === ficha);
      const comun = { pieza: 'esquinas', forma: 'cilindro', ...BAJA } as const;
      return [
        {
          ...comun,
          id: `chincheta-${String(ficha)}/aguja`,
          en: en(RESTA, punto, ENCIMA),
          mide: [CHINCHETA.aguja, CHINCHETA.alto, CHINCHETA.aguja],
          material: 'aluminio',
        },
        {
          ...comun,
          id: `chincheta-${String(ficha)}`,
          en: en(RESTA, punto, ENCIMA + CHINCHETA.alto),
          mide: [CHINCHETA.cabeza, CHINCHETA.grueso, CHINCHETA.cabeza],
          material: sirve ? 'papel' : 'estaño',
          tono: sirve ? 0.6 : -0.2,
          impresos: [letra(String(ficha), 0.4 * U)],
        },
      ];
    }),
    ...(empieza ? [] : ahora).flatMap((a, i, todas) =>
      todas.slice(i + 1).map((b): Solido => ({
        id: `goma-${String(a.ficha)}-${String(b.ficha)}`,
        pieza: 'esquinas',
        forma: 'hilo',
        en: en(RESTA, a.flecha, ENCIMA + 0.35),
        hasta: en(RESTA, b.flecha, ENCIMA + 0.35),
        radio: 0.15,
        material: 'tungsteno',
        ...BAJA,
      })),
    ),
    ...flecha(
      'mas-proximo',
      'mas-proximo',
      origen,
      en(RESTA, cerca.flecha, EN_ALTO),
      { radio: 0.2, arco: 0, tendida: !empieza },
      { luz: empieza ? 0 : LUZ },
    ),
    ...flecha(
      'pedida/en-la-resta',
      'apoyo',
      origen,
      en(RESTA, pedida.flecha, EN_ALTO),
      { radio: 0.12, arco: 0, tendida: pide, material: 'tungsteno' },
      { luz: 0 },
    ),
  ];
}

const BANDEJA = { centro: [-3.75 * U, 2.425 * U], mide: [6.3 * U, 2 * U] } as const;
const FILA = 0.48 * U;
/** Lo que ocupa el nombre de cada fila. Las tiras empiezan todas detrás del más largo. */
const NOMBRE = { cuerpo: 0.36 * U, margen: 0.1, desde: -3.11 * U } as const;

/** Una fila por esquina pedida: su número, su sitio y la tira que se cortó al acabar la vuelta. */
function lasTiras({ vuelta, pide = false, empieza = false }: Estado): readonly Solido[] {
  const [x0, z0] = BANDEJA.centro;
  const hechas = empieza ? 0 : vuelta + 1;
  const filaEn = (i: number): number => (i - (VUELTAS.length - 1) / 2) * FILA;
  const primera = VUELTAS[0].guardadas;
  const pedidas = [...primera, ...VUELTAS.map((una) => una.pide)].slice(0, hechas + (pide ? 1 : 0));
  const izquierda = x0 - 1.04 * U;
  return [
    caja('bandeja', null, [x0, 0, z0], [BANDEJA.mide[0], SUELO, BANDEJA.mide[1]], PAPEL.material, {
      tono: PAPEL.tono,
    }),
    ...pedidas.map(({ ficha, flecha: punto }, i) => {
      const nombre = `${String(ficha)} ${sitio(punto)}`;
      const medio = ((nombre.length * 0.6 + NOMBRE.margen) * NOMBRE.cuerpo) / 2;
      const donde: V3 = [x0 + NOMBRE.desde + medio, SUELO, z0 + filaEn(i)];
      return letrero(`fila-${String(ficha)}`, 'distancias', donde, nombre, NOMBRE);
    }),
    ...VUELTAS.slice(0, hechas).map(({ cerca }, i) => {
      const largo = distancia(cerca) * U;
      return caja(
        `tira-${String(i + 1)}`,
        'distancias',
        [izquierda + largo / 2, SUELO, z0 + filaEn(i)],
        [largo, 0.3, 0.34 * U],
        'cobre',
        { tono: 0.2, impresos: [letra(decimal(distancia(cerca)), 0.32 * U)] },
      );
    }),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...lasFormas(estado),
  ...laResta(estado),
  ...laRegla(estado),
  ...lasTiras(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose } = conCamara(todo(REPOSO), { grados: 0, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 0.01, pose, solidos: todo(estado) });
