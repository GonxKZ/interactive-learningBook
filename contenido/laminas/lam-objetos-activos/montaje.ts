/**
 * Tres puestos, uno por objeto, cada uno con sus cosas y con su cola detrás. Al fondo, los tres circuitos que avisan. Delante
 * hay una sola vía, y por ella va quien atiende, que solo puede estar en un puesto a la vez. Los números son los del programa
 * del capítulo: una inclinación de 3 que lleva la primera partícula de 103 a 109.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

const PUESTOS = {
  sensor: { x: -12, cola: 'cola-del-sensor', orden: '1.º', material: 'laca' },
  integrador: { x: 0, cola: 'cola-del-integrador', orden: '2.º', material: 'oro' },
  radio: { x: 12, cola: 'cola-de-la-radio', orden: '3.º', material: 'cobre' },
} as const satisfies Readonly<Record<string, { x: number; cola: string; orden: string; material: Material }>>;
type Puesto = keyof typeof PUESTOS;
const LOS_TRES = ['sensor', 'integrador', 'radio'] as const satisfies readonly Puesto[];

export interface Estado {
  /** Lo que hay en cada cola. */
  readonly colas: Readonly<Partial<Record<Puesto, string>>>;
  /** Dónde está quien atiende. */
  readonly atiende: Puesto | null;
  /** Si el aparato está inclinado, y si el integrador ya lo sabe. */
  readonly inclinado: boolean;
  readonly apuntado: boolean;
  /** Dónde va la primera partícula. */
  readonly x: 100 | 103 | 109;
  /** Las letras que le quedan a la radio por mandar. */
  readonly quedan: number;
  readonly enciende: string | null;
}
export const REPOSO: Estado = {
  colas: { integrador: 'INCLINACION' },
  atiende: 'sensor',
  inclinado: true,
  apuntado: true,
  x: 109,
  quedan: 3,
  enciende: null,
};

const AL_PRINCIPIO: Estado = {
  colas: {},
  atiende: null,
  inclinado: true,
  apuntado: false,
  x: 100,
  quedan: 0,
  enciende: null,
};
const DESPUES: Estado = { ...AL_PRINCIPIO, apuntado: true, x: 103 };
/** Cuando ya se ha mandado una foto, con el envío a medias. */
const A_MEDIAS: Estado = { ...DESPUES, x: 109, quedan: 3 };

export const estadoDelPaso = pasosDe<Estado>({
  'una-inclinacion': [
    { ...AL_PRINCIPIO, colas: { sensor: 'TIEMPO' }, enciende: 'un-milisegundo' },
    { ...AL_PRINCIPIO, atiende: 'sensor', enciende: 'sensor' },
    { ...AL_PRINCIPIO, enciende: 'repartidor' },
    { ...AL_PRINCIPIO, colas: { sensor: 'CONVERTIDO' }, enciende: 'conversion-lista' },
    {
      ...AL_PRINCIPIO,
      colas: { integrador: 'INCLINACION' },
      atiende: 'sensor',
      enciende: 'cola-del-integrador',
    },
    { ...AL_PRINCIPIO, apuntado: true, atiende: 'integrador', enciende: 'ultima-inclinacion' },
    { ...DESPUES, atiende: 'integrador', enciende: 'posiciones' },
    { ...DESPUES, x: 109, colas: { radio: 'FOTO' }, atiende: 'integrador', enciende: 'cola-de-la-radio' },
    { ...A_MEDIAS, quedan: 4, atiende: 'radio', enciende: 'enviando' },
    { ...A_MEDIAS, colas: { radio: 'ENVIADO' }, enciende: 'letra-enviada' },
    { ...A_MEDIAS, quedan: 0, enciende: 'libre' },
  ],
  'dos-a-la-vez': [
    { ...A_MEDIAS, enciende: 'interrupciones' },
    { ...A_MEDIAS, colas: { sensor: 'CONVERTIDO' }, enciende: 'cola-del-sensor' },
    { ...A_MEDIAS, colas: { sensor: 'CONVERTIDO', radio: 'ENVIADO' }, enciende: 'cola-de-la-radio' },
    {
      ...A_MEDIAS,
      colas: { sensor: 'CONVERTIDO', radio: 'ENVIADO' },
      atiende: 'sensor',
      enciende: 'repartidor',
    },
    {
      ...A_MEDIAS,
      colas: { integrador: 'INCLINACION', radio: 'ENVIADO' },
      atiende: 'sensor',
      enciende: 'sensor',
    },
    { ...A_MEDIAS, colas: { radio: 'ENVIADO' }, atiende: 'integrador', enciende: 'integrador' },
    { ...A_MEDIAS, quedan: 2, atiende: 'radio', enciende: 'radio' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.65): number =>
  enciende === pieza ? cuanta : 0;

/** De atrás adelante: los circuitos, las colas, los puestos, los nombres y la vía. */
const [CIRCUITOS, COLAS, MESA, NOMBRES, VIA] = [-8.9, -3.4, 0.6, 4.3, 7.9];
const [ANCHO, SUELO] = [10.4, 0.4];
/** Sitios de cada cola, y la distancia entre dos. Se llena por la derecha, para que los hilos no crucen los letreros. */
const [SITIOS, PASO] = [8, 1.22];
const PRIMERO = ((SITIOS - 1) / 2) * PASO;

function puesto(estado: Estado, cual: Puesto): readonly Solido[] {
  const { x, cola, orden, material } = PUESTOS[cual];
  const recado = estado.colas[cual];
  const delaCola = luzDe(estado, cola);
  return [
    caja(`${cual}/mesa`, cual, [x, 0, MESA], [ANCHO, SUELO, 4.4], 'carton', {
      luz: luzDe(estado, cual, 0.25),
    }),
    caja(`${cual}/canto`, cual, [x, SUELO, MESA + 2.1], [ANCHO, 0.12, 0.2], material, {
      luz: luzDe(estado, cual, 0.5),
    }),
    ...cartela(
      `${cual}/nombre`,
      cual,
      [x, 0, NOMBRES],
      { renglones: [`${orden} ${cual}`], cuerpo: 1.05, ancho: ANCHO },
      { luz: luzDe(estado, cual) },
    ),
    // La cola: ocho sitios, y el recado en el primero.
    caja(`${cola}/bandeja`, cola, [x, 0, COLAS], [ANCHO, 0.3, 1.5], 'resina', {
      luz: luzDe(estado, cola, 0.1),
    }),
    {
      ...caja(`${cola}/sitio`, cola, [x - PRIMERO, 0.3, COLAS], [1.05, 0.08, 1.1], 'ceramica', {
        tono: -0.25,
      }),
      copias: { cuantas: [SITIOS, 1, 1], paso: [PASO, 1, 1] },
    },
    ...(recado === undefined
      ? []
      : [
          caja(`${cola}/recado`, cola, [x + PRIMERO, 0.38, COLAS], [0.95, 0.55, 1], 'papel', {
            luz: delaCola === 0 ? 0.35 : 1,
          }),
        ]),
    ...cartela(
      `${cola}/dice`,
      cola,
      [x, 0, COLAS - 1.7],
      { renglones: [recado ?? 'vacía'], cuerpo: 1.05, ancho: ANCHO, alza: 0.35 },
      { luz: delaCola },
    ),
  ];
}

/** Una tabla inclinada, o derecha: el aparato en la mano, y la copia que guarda el integrador. */
const inclinacion = (
  id: string,
  pieza: string,
  [x, z]: readonly [number, number],
  ancho: number,
  si: boolean,
  luz: number,
): readonly Solido[] => [
  caja(`${id}/pie`, pieza, [x, SUELO, z], [0.5, 0.55, 1.1], 'resina', { luz: luz * 0.15 }),
  caja(`${id}/tabla`, pieza, [x, SUELO + 0.55, z], [ancho, 0.22, 1.7], 'aluminio', {
    giro: [0, 0, si ? -14 : 0],
    luz,
  }),
];

/** Lo que solo toca el integrador: sus cuatro partículas y el último número que le dieron. */
function delIntegrador(estado: Estado): readonly Solido[] {
  const { x } = PUESTOS.integrador;
  const mas = { luz: luzDe(estado, 'posiciones', 0.8) };
  // De 100 a 109, exagerado para que se vea.
  const corre = (estado.x - 100) * 0.13;
  return [
    ...inclinacion(
      'copia',
      'ultima-inclinacion',
      [x - 3.3, MESA - 0.5],
      2.4,
      estado.apuntado,
      luzDe(estado, 'ultima-inclinacion'),
    ),
    caja('posiciones/tabla', 'posiciones', [x + 1.7, SUELO, MESA - 0.1], [6, 0.12, 3.3], 'resina', {
      luz: luzDe(estado, 'posiciones', 0.1),
    }),
    ...[0, 1, 2, 3].map((cual): Solido => ({
      id: `particula/${String(cual)}`,
      pieza: 'posiciones',
      forma: 'esfera',
      en: [x - 0.4 + cual * 1.05 + corre, SUELO + 0.12, MESA - 1.3 + cual * 0.8],
      mide: [0.7, 0.7, 0.7],
      material: 'papel',
      ...mas,
    })),
    caja('posiciones/dice', 'posiciones', [x + 3.4, SUELO + 0.12, MESA - 1.15], [2.2, 0.14, 1], 'papel', {
      impresos: [letra(String(estado.x), 0.85)],
      ...mas,
    }),
  ];
}

/** Los dos estados de la radio, con la clavija en uno de ellos, y las letras que faltan por salir. */
function deLaRadio(estado: Estado): readonly Solido[] {
  const { x } = PUESTOS.radio;
  const manda = estado.quedan > 0;
  const casilla = (pieza: 'libre' | 'enviando', z: number): Solido =>
    caja(`radio/${pieza}`, pieza, [x - 2, SUELO, z], [5.6, 0.22, 1.7], 'papel', {
      impresos: [letra(pieza, 0.85, [-0.4, 0])],
      luz: luzDe(estado, pieza),
    });
  return [
    casilla('libre', MESA - 1),
    casilla('enviando', MESA + 1),
    {
      id: 'radio/clavija',
      pieza: manda ? 'enviando' : 'libre',
      forma: 'cilindro',
      en: [x + 0.25, SUELO + 0.22, manda ? MESA + 1 : MESA - 1],
      mide: [0.7, 0.8, 0.7],
      material: 'cobre',
      luz: luzDe(estado, 'libre') || luzDe(estado, 'enviando'),
    },
    ...Array.from({ length: 4 }, (_, i): Solido => {
      const ido = i >= estado.quedan;
      return caja(
        `letra/${String(i)}`,
        'enviando',
        [x + 2 + i * 0.85, SUELO, ido ? MESA - 0.9 : MESA + 1],
        [0.7, ido ? 0.06 : 0.75, 0.9],
        'cobre',
        {
          tono: ido ? -0.4 : 0.1,
          luz: ido ? 0 : luzDe(estado, 'enviando'),
        },
      );
    }),
  ];
}

/** Los dos que avisan a la vez. El de cada milisegundo no tiene que ver. */
const LOS_DOS = ['conversion-lista', 'letra-enviada'];

/** Los tres circuitos y el recado que deja cada uno. */
function circuitos(estado: Estado): readonly Solido[] {
  const { colas, enciende } = estado;
  const aLaVez = enciende === 'interrupciones';
  const uno = (
    pieza: string,
    x: number,
    rotulo: string,
    haciaCola: readonly Puesto[],
    recado: string,
  ): readonly Solido[] => {
    const suya = luzDe(estado, pieza) || (aLaVez && LOS_DOS.includes(pieza) ? 0.65 : 0);
    return [
      caja(`${pieza}/placa`, pieza, [x, 0, CIRCUITOS], [9.4, 0.45, 2.6], 'laca', {
        tono: -0.25,
        luz: suya * 0.4,
      }),
      caja(`${pieza}/chip`, pieza, [x, 0.45, CIRCUITOS + 0.2], [8.6, 0.35, 2], 'resina', {
        impresos: [letra(rotulo, 1.5, [0, 0], { tinta: 'claro' })],
        luz: suya * 0.15,
      }),
      ...haciaCola.flatMap((puesto) =>
        flecha(
          `${pieza}/deja/${puesto}`,
          pieza,
          // Del lado de la cola a la que va, para no cruzar su letrero.
          [x + (PUESTOS[puesto].x < x ? -3.9 : 3.9), 0.7, CIRCUITOS + 1],
          [PUESTOS[puesto].x + PRIMERO, 0.95, COLAS],
          { arco: 1.4, radio: 0.12, tendida: colas[puesto] === recado },
          { luz: suya === 0 ? 0 : 1 },
        ),
      ),
    ];
  };
  return [
    ...uno('conversion-lista', -12, 'medida', ['sensor'], 'CONVERTIDO'),
    ...uno('un-milisegundo', 0, '1 ms', ['sensor', 'integrador'], 'TIEMPO'),
    ...uno('letra-enviada', 12, 'letra', ['radio'], 'ENVIADO'),
  ];
}

/** Quien atiende va por una vía. Si nadie tiene nada, espera a un lado. */
function repartidor(estado: Estado): readonly Solido[] {
  const x = estado.atiende === null ? -18.6 : PUESTOS[estado.atiende].x;
  const mas = { luz: luzDe(estado, 'repartidor', 0.9) };
  return [
    caja('via', 'repartidor', [-1.5, 0, VIA], [36.6, 0.2, 1.3], 'aluminio', {
      tono: -0.3,
      luz: luzDe(estado, 'repartidor', 0.2),
    }),
    caja('carro', 'repartidor', [x, 0.2, VIA], [2.6, 0.55, 1.6], 'estaño', mas),
    {
      id: 'carro/cuerpo',
      pieza: 'repartidor',
      forma: 'cilindro',
      en: [x, 0.75, VIA],
      mide: [1, 1.1, 1],
      material: 'estaño',
      ...mas,
    },
    {
      id: 'carro/cabeza',
      pieza: 'repartidor',
      forma: 'esfera',
      en: [x, 1.75, VIA],
      mide: [0.95, 0.95, 0.95],
      material: 'papel',
      ...mas,
    },
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...LOS_TRES.flatMap((cual) => puesto(estado, cual)),
      ...inclinacion(
        'aparato',
        'sensor',
        [PUESTOS.sensor.x, MESA],
        6,
        estado.inclinado,
        luzDe(estado, 'sensor'),
      ),
      ...delIntegrador(estado),
      ...deLaRadio(estado),
      ...circuitos(estado),
      ...repartidor(estado),
    ],
    { grados: -7, altura: 44 },
  );
