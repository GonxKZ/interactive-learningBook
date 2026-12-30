/**
 * El tiempo va de izquierda a derecha. Los bytes son una regleta con un carril por miembro, que empieza al pedirlos y
 * acaba al liberarlos. La partícula es el bloque de cobre que lleva encima, y se queda corta por los dos lados.
 *
 * Detrás están las cuatro operaciones, del material de lo que tratan: de aluminio las del sitio y de cobre las del
 * objeto. Delante, lo que se puede hacer con el puntero en cada tramo. Lo que se hace sin poder hacerse sale en laca.
 *
 * Los letreros de las operaciones son los que escribe `cuatro-fases`. La dirección es el final de la que da ese programa
 * con la aleatorización apagada, y la siguiente petición de 8 bytes vuelve a dar la misma.
 */
import { bandeja, caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { FINAL, REPOSO } from './casos.ts';
import type { Columna, Estado, Operacion, Trozo } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';
export type { Estado } from './casos.ts';

const SUELO = 0.4;
const CUERPO = 1.25;
/** Lo que se ve de lo que no se puede, o de la palabra que no se ha escrito. */
const HUELLA = 0.08;
const BORDE = { margen: 0.35, grosor: SUELO } as const;

/** Lo que avanza una letra, en partes de su cuerpo. La del código es más estrecha que la de los letreros. */
const AVANCE = { codigo: 0.52, interfaz: 0.62 } as const;
/** El cuerpo con el que un texto cabe en una pieza, sin pasar de lo que mide en las demás. */
const cuerpoPara = (
  texto: string,
  ancho: number,
  comoMucho: number,
  cual: keyof typeof AVANCE = 'codigo',
): number => Math.min(comoMucho, (ancho - 0.35) / (AVANCE[cual] * Math.max(1, Array.from(texto).length)));

/* El tiempo ---------------------------------------------------------------------------------------- */

const [EMPIEZA, TRAMO] = [-15.6, 9.9] as const;
/** Dónde cae un momento. El 0 es la primera operación, y el 3, la última. */
const corte = (cuando: number): number => EMPIEZA + cuando * TRAMO;
/** De dónde a dónde va lo que hay entre dos momentos, sin tocar los filos. */
function entre(de: number, a: number): readonly [desde: number, hasta: number] {
  return [corte(de) + 0.3, a === FINAL ? corte(a) : corte(a) - 0.3];
}
const enMedio = ([desde, hasta]: readonly [number, number]): number => (desde + hasta) / 2;
const anchoDe = ([desde, hasta]: readonly [number, number]): number => hasta - desde;

/** Los rótulos de cada fila, a la izquierda de donde empieza el tiempo. */
const ROTULO = { x: -20.15, ancho: 7.7 } as const;

/* Las cuatro operaciones --------------------------------------------------------------------------- */

const Z_DE_LAS_OPERACIONES = { nombre: -11.2, fila: -7.4 } as const;
const DETRAS: Mas = { aparte: [0, 2, 0], turno: 0.1 };

interface DeSiempre {
  readonly cual: Operacion;
  readonly pieza: string;
  readonly debajo: string;
  readonly material: Material;
}
const OPERACIONES = [
  { cual: 'pide', pieza: 'new/pedir', debajo: '8 bytes', material: 'aluminio' },
  { cual: 'construye', pieza: 'new/construir', debajo: '', material: 'cobre' },
  { cual: 'destruye', pieza: 'delete/destruir', debajo: '~Particula', material: 'cobre' },
  { cual: 'libera', pieza: 'delete/liberar', debajo: '8 bytes', material: 'aluminio' },
] as const satisfies readonly DeSiempre[];
const [HONDO_DE_OPERACION, ANCHO_DE_OPERACION] = [3.7, TRAMO - 0.4] as const;
/** Lo que mide la letra de una operación, y la de la palabra que las junta, que está más lejos. */
const [DE_OPERACION, DE_PALABRA] = [1.5, 1.56] as const;

function lasOperaciones({ letreros, filos, lanza, mira }: Estado): readonly Solido[] {
  return OPERACIONES.flatMap(({ cual, pieza, debajo, material }, i): readonly Solido[] => {
    const luz = mira === pieza ? 1 : 0;
    const hecha = filos.some(([una]) => una === cual);
    const x = corte(i);
    const [dice, suyo = debajo] = letreros[cual] ?? [cual];
    const alto = (hecha ? 0.8 : 0.3) + 0.4 * luz;
    if (cual !== 'construye') {
      return [
        caja(
          `operacion-${pieza}`,
          pieza,
          [x, SUELO, Z_DE_LAS_OPERACIONES.fila],
          [ANCHO_DE_OPERACION, alto, HONDO_DE_OPERACION],
          material,
          {
            luz,
            impresos: [
              // Un poco hacia atrás, para que lo levantado que hay delante no roce el segundo.
              letra(dice, cuerpoPara(dice, ANCHO_DE_OPERACION, DE_OPERACION), [0, -1]),
              letra(suyo, cuerpoPara(suyo, ANCHO_DE_OPERACION, DE_OPERACION), [0, 0.7]),
            ],
            ...DETRAS,
          },
        ),
      ];
    }
    // La de construir puede acabar de dos maneras, y la segunda ocupa la mitad de su sitio.
    const suLuz = mira === 'new/lanza' ? 1 : 0;
    return [
      caja(
        `operacion-${pieza}`,
        pieza,
        [x, SUELO, Z_DE_LAS_OPERACIONES.fila - 0.95],
        [ANCHO_DE_OPERACION, alto, 1.8],
        material,
        { luz, impresos: [letra(dice, cuerpoPara(dice, ANCHO_DE_OPERACION, DE_OPERACION))], ...DETRAS },
      ),
      caja(
        'si-lanza',
        'new/lanza',
        [x, SUELO, Z_DE_LAS_OPERACIONES.fila + 0.95],
        [ANCHO_DE_OPERACION, (lanza === undefined ? 0.3 : 0.7) + 0.2 * suLuz, 1.8],
        lanza === undefined ? 'resina' : 'aluminio',
        { luz: suLuz, impresos: [letra(lanza ?? 'si lanza', DE_OPERACION)], ...DETRAS },
      ),
    ];
  });
}

/** Lo que se escribe para juntarlas de dos en dos. Lo que no se escribe se queda tumbado. */
function lasPalabras({ palabras: [primera, segunda], mira }: Estado): readonly Solido[] {
  const ancho = 2 * TRAMO - 0.4;
  const palabra = (pieza: 'new' | 'delete', texto: string, donde: number): Solido =>
    caja(
      `palabra-${pieza}`,
      pieza,
      [corte(donde) + TRAMO / 2, SUELO, Z_DE_LAS_OPERACIONES.nombre],
      [ancho, texto === '' ? HUELLA : 0.7, 2.2],
      'resina',
      {
        luz: mira === pieza ? 1 : 0,
        impresos: texto === '' ? [] : [letra(texto, cuerpoPara(texto, ancho, DE_PALABRA))],
        ...DETRAS,
      },
    );
  return [palabra('new', primera, 0), palabra('delete', segunda, 2)];
}

/* El sitio ----------------------------------------------------------------------------------------- */

const ENTRE_CARRILES = 2.5;
const CARRILES = [
  { id: 'x', z: -3.35 },
  { id: 'v', z: -3.35 + ENTRE_CARRILES },
] as const;
const HONDO_DE_CARRIL = 2.3;
/** La regleta: los bytes, sin nada encima. */
const REGLETA = 0.4;
const ENCIMA = SUELO + REGLETA;
/** Lo que levanta un objeto vivo, y lo que levantan los bytes que no son de ninguno. */
const [BLOQUE, SIN_NADIE] = [1, 0.12] as const;
/**
 * El tono de cada carril, para distinguirlos. El cobre va más claro de la cuenta: con el suyo, según le dé la luz, un
 * número sale en negro y el de al lado en blanco.
 */
const TONOS = { carton: [0, -0.12], cobre: [0.1, 0.24] } as const;

function losTrozos({ trozos, mira }: Estado): readonly Solido[] {
  return trozos.flatMap(({ id, pieza, de, a, dice, alza, carril: primero = 0, seLeeEn }) => {
    const luz = mira === pieza ? 1 : 0;
    const tramo = entre(de, a);
    const ancho = anchoDe(tramo);
    const alLado = seLeeEn === undefined ? 0 : corte(seLeeEn) - enMedio(tramo);
    const material = alza === undefined ? 'carton' : 'cobre';
    const mas: Mas =
      alza === undefined
        ? { luz }
        : { luz: Math.max(luz, alza === 0.5 ? 0.5 : 0), aparte: [0, 1.8, 0], turno: 0.4 };
    return dice.map((texto, i) => {
      const cual = primero + i;
      const { id: carril, z } = CARRILES[cual] ?? CARRILES[0];
      return caja(
        `${id}-${carril}`,
        pieza,
        [enMedio(tramo), ENCIMA, z],
        [ancho, alza === undefined ? SIN_NADIE : BLOQUE * alza + 0.25 * luz, HONDO_DE_CARRIL],
        material,
        {
          tono: TONOS[material][cual] ?? 0,
          impresos: [letra(texto, cuerpoPara(texto, ancho, alza === undefined ? 1.5 : 1.8), [alLado, 0])],
          ...mas,
        },
      );
    });
  });
}

/** Lo que se aparta una flecha del borde de donde llega: lo justo para no pisar lo que hay escrito en medio. */
const JUNTO_AL_BORDE = 0.6;

/** De la carta a sus letras. Sale de donde llega la flecha de `p`, y así se sigue el camino de una vez. */
function deLaCartaASusLetras({ trozos, mira }: Estado): readonly Solido[] {
  const letras = trozos.find(({ carril }) => carril === 0);
  if (letras === undefined) return [];
  const [x, alto] = [corte(letras.de) + 0.3 + JUNTO_AL_BORDE, ENCIMA + BLOQUE];
  return flecha(
    'guarda',
    letras.pieza,
    [x, alto, CARRILES[1].z],
    [x, alto, CARRILES[0].z + 0.85],
    { arco: 0.6, radio: 0.11 },
    { luz: mira === letras.pieza ? 1 : 0, aparte: [0, 1.8, 0], turno: 0.4 },
  );
}

const laRegleta = ({ sitios, miembros, mira }: Estado): readonly Solido[] =>
  sitios.map(([de, a, carril], i) => {
    const [desde, hasta] = [corte(de) + 0.15, a === FINAL ? corte(a) : corte(a) - 0.15];
    const cuantos = carril === undefined ? miembros.length : 1;
    return caja(
      i === 0 ? 'regleta' : `regleta-${String(i)}`,
      'sitio',
      [(desde + hasta) / 2, SUELO, CARRILES[carril ?? 0].z + ((cuantos - 1) * ENTRE_CARRILES) / 2],
      [hasta - desde, REGLETA, cuantos * ENTRE_CARRILES - 0.1],
      'aluminio',
      { luz: mira === 'sitio' ? 1 : mira === 'new/pedir' ? 0.6 : 0 },
    );
  });

const rotulo = (
  id: string,
  pieza: string,
  texto: string,
  z: number,
  fondo: number,
  mas: Mas & { cuerpo?: number; material?: Material; letra?: Impreso['letra'] } = {},
): Solido => {
  const { cuerpo = CUERPO, material = 'papel', letra: cual = 'codigo', ...resto } = mas;
  return caja(id, pieza, [ROTULO.x, SUELO, z], [ROTULO.ancho, 0.25, fondo], material, {
    impresos:
      texto === '' ? [] : [letra(texto, cuerpoPara(texto, ROTULO.ancho, cuerpo), [0, 0], { letra: cual })],
    ...resto,
  });
};

const rotulosDelSitio = ({ miembros, mira }: Estado): readonly Solido[] =>
  CARRILES.map(({ id, z }, i) =>
    rotulo(`rotulo-${id}`, 'sitio', miembros[i] ?? '', z, HONDO_DE_CARRIL, {
      cuerpo: 1.4,
      luz: mira === 'sitio' ? 1 : 0,
    }),
  );

/** El filo de cada operación, que separa lo de antes de lo de después. */
function losFilos({ filos, sitios, lanza, mira }: Estado): readonly Solido[] {
  const filo = (id: string, pieza: string, material: Material, x: number, dentro: boolean): Solido =>
    caja(id, pieza, [x, dentro ? ENCIMA : SUELO, -2.1], [0.24, dentro ? 0.8 : 1.2, 4.9], material, {
      luz: mira === pieza ? 1 : 0,
    });
  return [
    ...filos.flatMap(([cual, cuando]): readonly Solido[] => {
      const { pieza, material } = OPERACIONES.find((una) => una.cual === cual) ?? OPERACIONES[0];
      // Si los dos carriles no van a la vez, el filo sale del suelo, que en uno de ellos puede no haber bytes.
      const dentro = sitios.some(([de, a, carril]) => carril === undefined && cuando > de && cuando < a);
      const suya = `${cual}-${String(cuando)}`;
      return [
        filo(`filo-${suya}`, pieza, material, corte(cuando), dentro),
        // Las cuatro de siempre siguen hasta la tabla, que cambia con ellas.
        ...(Number.isInteger(cuando)
          ? [
              caja(
                `raya-${suya}`,
                pieza,
                [corte(cuando), SUELO, Z_DE_LA_TABLA.medio],
                [0.24, 0.1, 8.3],
                material,
                { luz: mira === pieza ? 1 : 0 },
              ),
            ]
          : []),
      ];
    }),
    // Pegado al de construir va el que libera, y ahí se acaba el sitio.
    ...(lanza === undefined ? [] : [filo('filo-lanza', 'new/lanza', 'aluminio', corte(1) + 0.32, false)]),
  ];
}

/* El puntero --------------------------------------------------------------------------------------- */

const FILAS = ['construir', 'p->x()', 'delete p'] as const;
const ENTRE_FILAS = 2.1;
const PRIMERA_FILA = 2.2;
const Z_DE_LA_TABLA = { medio: PRIMERA_FILA + 1.5 * ENTRE_FILAS } as const;
const zDeFila = (cual: number): number => PRIMERA_FILA + cual * ENTRE_FILAS;
/** Lo que pone donde iría la dirección cuando no hay ninguna que seguir. */
const SIN_DIRECCION: readonly string[] = ['0', 'nadie la tiene', 'sin nombre'];

/** Hasta dónde sube lo que hay en un momento en la dirección de `p`, que no es la de las letras de una carta. */
function loQueHay(trozos: readonly Trozo[], cuando: number): number {
  const suyo = trozos.findLast(({ de, a, carril }) => carril !== 0 && cuando >= de && cuando < a);
  if (suyo === undefined) return SUELO + 0.15;
  return ENCIMA + (suyo.alza === undefined ? SIN_NADIE : BLOQUE * suyo.alza);
}

function elPuntero({ columnas, trozos, filas = FILAS, miembros, lanza, mira }: Estado): readonly Solido[] {
  return columnas.flatMap(
    ({ pieza, de, a, tiene, puede, mal = false }: Columna, orden): readonly Solido[] => {
      const luz = mira === pieza ? 1 : 0;
      const [principio, hasta] = entre(de, a);
      const desde = principio + (lanza !== undefined && de === 1 ? 0.25 : 0);
      const [x, ancho] = [(desde + hasta) / 2, hasta - desde];
      // La flecha va a la última partícula que haya nacido en ese tramo.
      const cuando = trozos.findLast((uno) => uno.alza !== undefined && uno.de >= de && uno.a <= a)?.de ?? de;
      const hilo = Math.max(corte(cuando) + 0.3, desde) + JUNTO_AL_BORDE;
      const suya = `${String(orden)}-${pieza}`;
      return [
        caja(`direccion-${suya}`, pieza, [x, SUELO, zDeFila(0)], [ancho, 0.3, 1.9], 'papel', {
          luz,
          impresos: [letra(tiene, cuerpoPara(tiene, ancho, CUERPO))],
        }),
        ...puede.map((dice, i) => {
          const roto = mal && dice !== '';
          return caja(
            `puede-${suya}-${filas[i] ?? ''}`,
            pieza,
            [x, SUELO, zDeFila(i + 1)],
            [ancho, dice === '' ? HUELLA : 0.55, 1.9],
            dice === '' ? 'carton' : roto ? 'laca' : 'oro',
            {
              luz,
              tono: dice === '' ? -0.15 : 0,
              impresos: [
                letra(dice === '' ? 'no' : dice, cuerpoPara(dice, ancho, CUERPO, 'interfaz'), [0, 0], {
                  letra: 'interfaz',
                }),
              ],
            },
          );
        }),
        ...(SIN_DIRECCION.includes(tiene)
          ? []
          : flecha(
              `apunta-${suya}`,
              pieza,
              [hilo, SUELO + 0.3, zDeFila(0) - 0.72],
              [hilo, loQueHay(trozos, cuando), miembros.length === 1 ? CARRILES[0].z + 1 : 0.1],
              { arco: 0.6, radio: 0.11 },
              { luz },
            )),
      ];
    },
  );
}

/** Lo que se dice del sitio que ya no es de nadie conocido, desde lo último que haya pasado hasta el borde. */
function elCartel({ cartel = [], columnas, filos, lanza, mira }: Estado): readonly Solido[] {
  const suya = columnas.at(-1);
  if (cartel.length === 0 || suya === undefined) return [];
  const { pieza, de, a } = suya;
  const [desde, hasta] = entre(Math.max(de, ...filos.map(([, cuando]) => cuando)), a);
  const tramo = [desde + (lanza === undefined ? 0 : 0.25), hasta] as const;
  const ancho = anchoDe(tramo);
  const masLargo = cartel.reduce((largo, uno) => (uno.length > largo.length ? uno : largo), '');
  return [
    tarjeta(
      'de-otro',
      pieza,
      [enMedio(tramo), SUELO, -2.1],
      {
        renglones: cartel,
        cuerpo: cuerpoPara(masLargo, ancho, 1.32, 'interfaz'),
        ancho,
        fondo: 4.8,
        grosor: 0.15,
        material: 'carton',
        letra: 'interfaz',
      },
      { luz: mira === pieza ? 1 : 0 },
    ),
  ];
}

const rotulosDelPuntero = ({ filas = FILAS, mira }: Estado): readonly Solido[] =>
  ['dirección', ...filas].map((texto, i) =>
    rotulo(`fila-${String(i)}`, 'puntero', texto, zDeFila(i), 1.9, { luz: mira === 'puntero' ? 1 : 0 }),
  );

/* Todo junto --------------------------------------------------------------------------------------- */

const partes = (estado: Estado) => ({
  operaciones: lasOperaciones(estado),
  palabras: lasPalabras(estado),
  regleta: laRegleta(estado),
  trozos: losTrozos(estado),
  guarda: deLaCartaASusLetras(estado),
  rotulosDelSitio: rotulosDelSitio(estado),
  filos: losFilos(estado),
  puntero: elPuntero(estado),
  cartel: elCartel(estado),
  rotulosDelPuntero: rotulosDelPuntero(estado),
});

/** Los suelos se miden en reposo, y así no cambian en ningún paso. */
const enReposo = partes(REPOSO);
const deLa = (palabra: 'new' | 'delete'): readonly Solido[] =>
  [...enReposo.operaciones, ...enReposo.palabras].filter(({ pieza = '' }) => pieza.startsWith(palabra));
const enElSuelo = (solidos: readonly Solido[]): readonly Solido[] =>
  solidos.filter(({ forma }) => forma === 'caja');
const SUELOS = [
  bandeja('suelo-de-new', 'new', deLa('new'), { ...BORDE, margen: 0.15 }),
  bandeja('suelo-de-delete', 'delete', deLa('delete'), { ...BORDE, margen: 0.15 }),
  caja('suelo-del-sitio', 'sitio', [0, 0, -2.1], [48.7, SUELO, 5.4], 'carton'),
  caja('suelo-del-puntero', 'puntero', [0, 0, Z_DE_LA_TABLA.medio], [48.7, SUELO, 8.7], 'carton'),
];

const todo = (estado: Estado): readonly Solido[] => [...SUELOS, ...Object.values(partes(estado)).flat()];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(enElSuelo(todo(REPOSO)), { grados: -8, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
