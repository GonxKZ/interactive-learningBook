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
const Z: Readonly<Record<Llamada, number>> = { medir: -5.4, envolver: 4.4 };
const RENGLON = 2;
const TABLILLA = 1.8;

/** La declaración está en un tablero que mira un poco hacia quien lee. `i` es la tablilla, de atrás adelante. */
const TABLERO = { grados: 24, fondo: 3 * RENGLON + 0.4 } as const;
const PENDIENTE = (TABLERO.grados * Math.PI) / 180;
const enElTablero = (z: number, i: number, [corre, separado]: readonly [number, number] = [0, 0]): V3 => {
  const baja = (i - 1) * RENGLON;
  return [
    X.declaracion + corre,
    (TABLERO.fondo / 2 - baja) * Math.sin(PENDIENTE) + separado * Math.cos(PENDIENTE),
    z + baja * Math.cos(PENDIENTE) + separado * Math.sin(PENDIENTE),
  ];
};
const INCLINADO: V3 = [TABLERO.grados, 0, 0];

const TABLILLAS = ['sustituye/plantilla', 'sustituye/fuera', 'sustituye/parametros'] as const;
/** Lo que dice cada tablilla. Si tiene un hueco para el tipo, lo que va antes y lo que va detrás. */
const DECLARACION: Readonly<Record<Llamada, readonly (string | readonly [string, string])[]>> = {
  medir: ['template <typename T>', 'void', ['', '::value_type const*']],
  envolver: ['template <typename T>', ['Envoltorio<', '>::tipo'], ['', ' x']],
};
const CUERPO = 1;
const TACO = { ancho: 2.5, alto: 0.42, fondo: 1.45 } as const;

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
  const alFrente = z + RENGLON / 2 + 0.3;
  const retirada = llamada === 'medir' && parada >= ACABA;
  const huecos = DECLARACION[llamada].filter((una) => typeof una !== 'string').length;
  const deLaDeclaracion = retirada ? z - APARTADA : z;
  const LADO: Mas = { aparte: [-2, 0, lejos], turno: 0.2 };
  const EN_MEDIO: Mas = { aparte: [0, 0.6, lejos], turno: 0.35 };
  /** Los tacos salen todos del que se deduce: antes de repartirlos están apilados encima. */
  const apilado = (cuantos: number): V3 => [X.llamada + 1.7, 0.35 + cuantos * TACO.alto, alFrente];

  return [
    ficha(
      `${llamada}/llamada`,
      'llamada',
      [X.llamada, 0, z - RENGLON / 2 - 0.3],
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
      enElTablero(deLaDeclaracion, 1),
      [ANCHO.declaracion + 0.8, 0.3, TABLERO.fondo],
      'carton',
      { giro: INCLINADO, tono: retirada ? -0.6 : -0.15, ...EN_MEDIO },
    ),
    ...TABLILLAS.flatMap((pieza, i): readonly Solido[] => {
      const dice = DECLARACION[llamada][i] ?? '';
      const id = `${llamada}/${pieza}`;
      const luz = suya(pieza);
      const mas: Mas = { giro: INCLINADO, luz, tono: retirada ? -0.45 : 0, ...EN_MEDIO };
      const sitio = (corre: number, separado: number): V3 =>
        enElTablero(deLaDeclaracion, i, [corre, separado]);
      const tablilla = (impresos: readonly Impreso[]): Solido =>
        caja(id, pieza, sitio(0, 0.3), [ANCHO.declaracion, 0.35, TABLILLA], 'papel', { ...mas, impresos });
      if (typeof dice === 'string') return [tablilla([letra(dice, CUERPO)])];
      const [antes, despues] = dice;
      const x = alRepartir(dice);
      const puesto = parada >= SUSTITUYE;
      const seSuelta = llamada === 'medir' && parada >= FALLA;
      /** Los huecos de las tablillas de antes: en la pila, sus tacos van debajo. */
      const debajo = DECLARACION[llamada].slice(0, i).filter((una) => typeof una !== 'string').length;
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
            ...(seSuelta ? { giro: [TABLERO.grados, -5, 0], luz: suya('vista') } : {}),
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
            [X.declaracion + ANCHO.declaracion / 2, enElTablero(z, 1)[1] + 0.5, z],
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
