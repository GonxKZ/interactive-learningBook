/**
 * Dos llamadas, una detrás de otra, con las mismas paradas. Al deducir sale un taco que pone `int`, y al sustituir hay uno en
 * cada hueco de la declaración donde ponía `T`.
 *
 * Atrás, `medir(7)`: con el taco puesto, lo que venía detrás se suelta, porque un `int` no tiene de eso. La plantilla se
 * aparta y su sitio lo ocupa la otra función. Delante, `envolver(7)`: todo encaja, y una de las tablillas manda abrir otra
 * caja. El fallo está dentro de esa, y la llamada se queda parada.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Llamada = 'medir' | 'envolver';

export interface Estado {
  /** La llamada de la que se habla. En reposo, ninguna. */
  readonly habla: Llamada | null;
  /** Por dónde va cada una, contando paradas; en `medir` la 5 es apartarse y la 6, quedarse con la otra. */
  readonly parada: Readonly<Record<Llamada, number>>;
  readonly luz: string | null;
}

const ULTIMA: Estado['parada'] = { medir: 4, envolver: 5 };
export const REPOSO: Estado = { habla: null, parada: ULTIMA, luz: null };

const recorre = (habla: Llamada, piezas: readonly string[]): readonly Estado[] =>
  piezas.map((luz, i): Estado => ({ habla, parada: { ...ULTIMA, [habla]: i + 1 }, luz }));

export const estadoDelPaso = pasosDe<Estado>({
  'un-siete': recorre('medir', ['llamada', 'deduce', 'sustituye/parametros', 'vista', 'retirada', 'otra']),
  'uno-de-mas-adentro': recorre('envolver', ['llamada', 'deduce', 'sustituye/fuera', 'dentro', 'error']),
}) satisfies EstadoDelPaso<Estado>;

const DEDUCE = 2;
const SUSTITUYE = 3;
const FALLA = 4;
const ACABA = 5;
const QUEDA_OTRA = 6;

/** Tres columnas: la llamada, la declaración y lo que pasa. */
const X = { llamada: -14.8, declaracion: -2.4, pasa: 12 } as const;
const ANCHO = { llamada: 8.2, declaracion: 14.9, pasa: 12.4 } as const;
const Z: Readonly<Record<Llamada, number>> = { medir: -5.2, envolver: 4.1 };
const RENGLON = 1.8;
const TABLILLA = 1.6;

interface Tablilla {
  readonly pieza: string;
  /** Lo que pone. Si tiene un hueco para el tipo, lo que va antes y lo que va detrás. */
  readonly dice: string | readonly [antes: string, despues: string];
}
const DECLARACION: Readonly<Record<Llamada, readonly Tablilla[]>> = {
  medir: [
    { pieza: 'sustituye/plantilla', dice: 'template <typename T>' },
    { pieza: 'sustituye/fuera', dice: 'void' },
    { pieza: 'sustituye/parametros', dice: ['', ' const&'] },
    { pieza: 'sustituye/parametros', dice: ['', '::value_type const*'] },
  ],
  envolver: [
    { pieza: 'sustituye/plantilla', dice: 'template <typename T>' },
    { pieza: 'sustituye/fuera', dice: ['Envoltorio<', '>::tipo'] },
    { pieza: 'sustituye/parametros', dice: ['', ' x'] },
  ],
};

/** La declaración está en un tablero que mira un poco hacia quien lee. */
const GRADOS = 24;
const PENDIENTE = (GRADOS * Math.PI) / 180;
const fondoDe = (llamada: Llamada): number => DECLARACION[llamada].length * RENGLON + 0.4;
/** Un sitio del tablero. `i` es la tablilla, de atrás adelante, y no tiene que ser entera. */
const enElTablero = (
  llamada: Llamada,
  z: number,
  i: number,
  [corre, separado]: readonly [number, number] = [0, 0],
): V3 => {
  const baja = (i - (DECLARACION[llamada].length - 1) / 2) * RENGLON;
  return [
    X.declaracion + corre,
    (fondoDe(llamada) / 2 - baja) * Math.sin(PENDIENTE) + separado * Math.cos(PENDIENTE),
    z + baja * Math.cos(PENDIENTE) + separado * Math.sin(PENDIENTE),
  ];
};
const INCLINADO: V3 = [GRADOS, 0, 0];

const CUERPO = 1;
const TACO = { ancho: 2.5, alto: 0.42, fondo: 1.45 } as const;
/** De la llamada a lo que se deduce de ella. Con menos, la pila de tacos taparía la llamada. */
const ENTRE_LAS_DOS = 3;

/** Dónde cae el centro de cada trozo de una tablilla con hueco, contado desde el de la tablilla. */
function alRepartir([antes, despues]: readonly [string, string]): Readonly<
  Record<'antes' | 'hueco' | 'despues', number>
> {
  const mide = (texto: string): number => (texto === '' ? 0 : anchoDeLetra(texto, CUERPO));
  const [uno, otro] = [mide(antes), mide(despues)];
  const empieza = -(uno + TACO.ancho + otro) / 2;
  return {
    antes: empieza + uno / 2,
    hueco: empieza + uno + TACO.ancho / 2,
    despues: empieza + uno + TACO.ancho + 0.25 + otro / 2,
  };
}

/** Lo que se echa atrás la plantilla que se retira. */
const APARTADA = 7.4;

const DE_LADO: Readonly<Record<Llamada, number>> = { medir: -1.8, envolver: 1.8 };

const enciende = ({ habla, luz }: Estado, llamada: Llamada, pieza: string): number =>
  habla === llamada && luz === pieza ? 0.9 : 0;

const ficha = (
  id: string,
  pieza: string,
  en: V3,
  [ancho, texto, cuerpo]: readonly [ancho: number, texto: string, cuerpo: number],
  { interfaz = false, ...mas }: Mas & { readonly interfaz?: boolean },
): Solido =>
  caja(id, pieza, en, [ancho, 0.35, TABLILLA], 'papel', {
    impresos: texto === '' ? [] : [letra(texto, cuerpo, [0, 0], { letra: interfaz ? 'interfaz' : 'codigo' })],
    ...mas,
  });

const taco = (id: string, pieza: string, en: V3, mas: Mas): Solido =>
  caja(id, pieza, en, [TACO.ancho, TACO.alto, TACO.fondo], 'oro', { impresos: [letra('int', 1.15)], ...mas });

/** Lo que hay antes de saber si falla: la llamada, el tipo que se deduce y la declaración con él puesto. */
function hastaSustituir(llamada: Llamada, estado: Estado): readonly Solido[] {
  const parada = estado.parada[llamada];
  const z = Z[llamada];
  const lejos = DE_LADO[llamada];
  const suya = (pieza: string): number => enciende(estado, llamada, pieza);
  const alFrente = z + ENTRE_LAS_DOS / 2;
  const retirada = llamada === 'medir' && parada >= ACABA;
  const suyas = DECLARACION[llamada];
  const huecosHasta = (i: number): number =>
    suyas.slice(0, i).filter(({ dice }) => typeof dice !== 'string').length;
  const huecos = huecosHasta(suyas.length);
  const deLaDeclaracion = retirada ? z - APARTADA : z;
  const LADO: Mas = { aparte: [-2, 0, lejos], turno: 0.2 };
  const EN_MEDIO: Mas = { aparte: [0, 0.6, lejos], turno: 0.35 };
  /** Los tacos salen todos del que se deduce: antes de repartirlos están apilados encima. */
  const apilado = (cuantos: number): V3 => [X.llamada + 1.7, 0.35 + cuantos * TACO.alto, alFrente];

  return [
    ficha(
      `${llamada}/llamada`,
      'llamada',
      [X.llamada, 0, z - ENTRE_LAS_DOS / 2],
      [ANCHO.llamada, `${llamada}(7)`, 1.17],
      { luz: suya('llamada'), ...LADO },
    ),
    caja(`${llamada}/deduce`, 'deduce', [X.llamada, 0, alFrente], [ANCHO.llamada, 0.35, TABLILLA], 'papel', {
      luz: suya('deduce'),
      tono: -0.1,
      impresos: [letra(parada >= DEDUCE ? 'T =' : 'T = ?', 1.25, [parada >= DEDUCE ? -1.9 : 0, 0])],
      ...LADO,
    }),
    ...(parada >= DEDUCE
      ? [
          // Solo se lee el de encima de la pila.
          taco(`${llamada}/deduce/taco`, 'deduce', apilado(0), {
            luz: suya('deduce'),
            ...(parada === DEDUCE ? { impresos: [] } : {}),
            ...LADO,
          }),
        ]
      : []),
    caja(
      `${llamada}/declaracion`,
      'sustituye',
      enElTablero(llamada, deLaDeclaracion, (suyas.length - 1) / 2),
      [ANCHO.declaracion + 0.8, 0.3, fondoDe(llamada)],
      'carton',
      { giro: INCLINADO, tono: retirada ? -0.6 : -0.15, ...EN_MEDIO },
    ),
    ...suyas.flatMap(({ pieza, dice }, i): readonly Solido[] => {
      const id = `${llamada}/tablilla-${String(i)}`;
      const luz = suya(pieza);
      const mas: Mas = { giro: INCLINADO, luz, tono: retirada ? -0.45 : 0, ...EN_MEDIO };
      const sitio = (corre: number, separado: number): V3 =>
        enElTablero(llamada, deLaDeclaracion, i, [corre, separado]);
      const tablilla = (impresos: readonly Impreso[]): Solido =>
        caja(id, pieza, sitio(0, 0.3), [ANCHO.declaracion, 0.35, TABLILLA], 'papel', { ...mas, impresos });
      if (typeof dice === 'string') return [tablilla([letra(dice, CUERPO)])];
      const [antes, despues] = dice;
      const x = alRepartir(dice);
      const puesto = parada >= SUSTITUYE;
      const seSuelta = llamada === 'medir' && i === suyas.length - 1 && parada >= FALLA;
      // En la pila, los tacos de las tablillas de antes van debajo.
      const debajo = huecosHasta(i);
      return [
        tablilla(antes === '' ? [] : [letra(antes, CUERPO, [x.antes, 0])]),
        caja(`${id}/hueco`, pieza, sitio(x.hueco, 0.65), [TACO.ancho, 0.1, TACO.fondo], 'carton', {
          ...mas,
          tono: -0.5,
          impresos: puesto ? [] : [letra('T', 1.15)],
        }),
        ...(parada >= DEDUCE
          ? [
              puesto
                ? taco(`${id}/taco`, pieza, sitio(x.hueco, 0.75), { ...mas, tono: 0 })
                : taco(`${id}/taco`, 'deduce', apilado(debajo + 1), {
                    luz: suya('deduce'),
                    ...(debajo + 1 < huecos ? { impresos: [] } : {}),
                    ...LADO,
                  }),
            ]
          : []),
        // Lo de detrás va en su propia tira. Si el tipo no lo tiene, se suelta.
        caja(
          `${id}/detras`,
          seSuelta ? 'vista' : pieza,
          sitio(x.despues + (seSuelta ? 0.9 : 0), seSuelta ? 1.1 : 0.65),
          [anchoDeLetra(despues, CUERPO) + 0.1, 0.12, 1.5],
          'papel',
          {
            ...mas,
            ...(seSuelta ? { giro: [GRADOS, -5, 0], luz: suya('vista') } : {}),
            impresos: [letra(despues, CUERPO)],
          },
        ),
      ];
    }),
  ];
}

/** El fallo se ve en la propia tablilla, y solo le cuesta el sitio a la plantilla. */
function sePerdona(estado: Estado): readonly Solido[] {
  const parada = estado.parada.medir;
  const z = Z.medir;
  const A_LA_DERECHA: Mas = { aparte: [2, 0, DE_LADO.medir], turno: 0.2 };
  const suya = (pieza: string): number => enciende(estado, 'medir', pieza);
  const ocupaElSitio = parada === QUEDA_OTRA;
  return [
    ...(parada >= FALLA
      ? [
          ficha('vista', 'vista', [X.pasa, 0, z + RENGLON], [ANCHO.pasa, 'eso no existe', 1.15], {
            luz: suya('vista'),
            interfaz: true,
            ...A_LA_DERECHA,
          }),
        ]
      : []),
    ...(parada === FALLA && estado.habla === 'medir'
      ? []
      : parada < FALLA
        ? []
        : [
            ficha('retirada', 'retirada', [X.pasa, 0, z], [ANCHO.pasa, 'se retira', 1.15], {
              luz: suya('retirada'),
              interfaz: true,
              tono: -0.15,
              ...A_LA_DERECHA,
            }),
          ]),
    // La otra candidata está esperando desde el principio. Cuando se queda sola, pasa al sitio de la plantilla.
    ficha(
      'otra',
      'otra',
      ocupaElSitio ? [X.declaracion, 0, z] : [X.pasa, 0, z - RENGLON],
      [ANCHO.pasa, 'medir(...)', 1.25],
      { luz: suya('otra'), ...A_LA_DERECHA },
    ),
  ];
}

/** Para saber qué es una tablilla hay que abrir otra caja, y lo que falla está dentro. */
function noSePerdona(estado: Estado): readonly Solido[] {
  const parada = estado.parada.envolver;
  const z = Z.envolver;
  const A_LA_DERECHA: Mas = { aparte: [2, 0, DE_LADO.envolver], turno: 0.2 };
  const suya = (pieza: string): number => enciende(estado, 'envolver', pieza);
  const abierta = parada >= FALLA;
  const centro = z - RENGLON / 2;
  const PARED = 1.1;
  const pared = (id: string, en: V3, mide: V3): Solido =>
    caja(`dentro/${id}`, 'dentro', en, mide, 'carton', {
      tono: 0.1,
      luz: suya('dentro') * 0.4,
      ...A_LA_DERECHA,
    });
  const fondo = 2 * RENGLON;
  return [
    pared('fondo', [X.pasa, 0, centro], [ANCHO.pasa, 0.2, fondo]),
    pared('atras', [X.pasa, 0.2, centro - fondo / 2 + 0.15], [ANCHO.pasa, PARED, 0.3]),
    pared('delante', [X.pasa, 0.2, centro + fondo / 2 - 0.15], [ANCHO.pasa, 0.5, 0.3]),
    pared('izquierda', [X.pasa - ANCHO.pasa / 2 + 0.15, 0.2, centro], [0.3, PARED, fondo - 0.6]),
    pared('derecha', [X.pasa + ANCHO.pasa / 2 - 0.15, 0.2, centro], [0.3, PARED, fondo - 0.6]),
    // La tapa lleva el nombre. Al abrirla se queda de pie detrás, y se ve lo que pedía.
    caja(
      'dentro/tapa',
      'dentro',
      abierta ? [X.pasa, 2, centro - fondo / 2 - 0.2] : [X.pasa, 0.2 + PARED, centro],
      [ANCHO.pasa, 0.25, abierta ? 2 : fondo],
      'papel',
      {
        ...(abierta ? { giro: [50, 0, 0] } : {}),
        luz: suya('dentro'),
        impresos: [letra('Envoltorio<int>', 1.1)],
        ...A_LA_DERECHA,
      },
    ),
    ...(abierta
      ? [
          caja('dentro/pide', 'dentro', [X.pasa, 0.2, centro + 0.1], [ANCHO.pasa - 1, 0.3, 2.4], 'papel', {
            luz: suya('dentro'),
            impresos: [letra('sizeof(int) >= 8', 1.05)],
            ...A_LA_DERECHA,
          }),
          ...flecha(
            'dentro/hilo',
            'dentro',
            [X.declaracion + ANCHO.declaracion / 2, enElTablero('envolver', z, 1)[1] + 0.5, z],
            [X.pasa - ANCHO.pasa / 2, 0.9, z],
            { arco: 0.3 },
            { luz: Math.max(0.2, suya('dentro')), ...A_LA_DERECHA },
          ),
        ]
      : []),
    ...(parada >= ACABA
      ? [
          ficha('error', 'error', [X.pasa, 0, z + RENGLON + 0.1], [ANCHO.pasa, 'no compila', 1.25], {
            luz: suya('error'),
            interfaz: true,
            ...A_LA_DERECHA,
          }),
        ]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...hastaSustituir('medir', estado),
  ...sePerdona(estado),
  ...hastaSustituir('envolver', estado),
  ...noSePerdona(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
