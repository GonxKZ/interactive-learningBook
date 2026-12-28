/**
 * Una tarjeta gráfica con un fotograma dentro. A la izquierda vive la escena, que es la planta de la ciudad entera. En
 * medio está el sombreador que descarta, con lo que va escribiendo a su derecha, y al fondo y delante, lo que se pinta con
 * ello. Las pistas van de quien escribe a quien lee. La CPU se queda fuera, y a la tarjeta le llega una sola pista suya.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { apoyado, cartel } from '#dominio/montaje/cuadro.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { pista } from '#dominio/montaje/pista.ts';
import { SUERTE_DE_CADA_UNO } from './ciudad.ts';
import { cajas, camara, ciudad, LADO, LUZ_DE, puntos } from './escena.ts';
import { DE_UNA_VEZ, EN_DUDA, lanzamiento, lista, mazo, ordenes, SE_DIBUJAN, TABLERO } from './listas.ts';
import { imagen, piramide } from './pantalla.ts';
import type { Pintada } from './pantalla.ts';

/** Lo que va pasando en un fotograma, por orden. */
const MOMENTOS = [
  'empieza',
  'prueba',
  'aparta',
  'ordena',
  'dibuja',
  'mide',
  'repasa',
  'termina',
  'colorea',
  // En el papel ya ha pasado todo, y no se está haciendo nada.
  'nada',
] as const;
export interface Estado {
  readonly momento: (typeof MOMENTOS)[number];
}
export const REPOSO: Estado = { momento: 'nada' };
export const estadoDelPaso = pasosDe<Estado>({
  'un-fotograma': MOMENTOS.slice(0, -1).map((momento) => ({ momento })),
}) satisfies EstadoDelPaso<Estado>;

/* — Dónde va cada cosa —————————————————————————————————————————————————————————————————— */

const CIUDAD: V3 = [-12.1, 0.45, -0.8];
const CHIP: V3 = [-2.9, 0, -0.1];
/** La placa, con un rincón que falta: ahí, fuera de ella, está la CPU. */
const PLACA = [
  [-19, -15],
  [20.6, -15],
  [20.6, 15],
  [-4.4, 15],
  [-4.4, 6.4],
  [-19, 6.4],
] as const;
/** Las cuatro manzanas que hay delante de la cámara son una tanda de 64. */
const TANDA = 306 * DE_UNA_VEZ;

const PINTADA: Partial<Record<Estado['momento'], Pintada>> = {
  empieza: 'vacia',
  prueba: 'vacia',
  aparta: 'vacia',
  ordena: 'vacia',
  colorea: 'color',
  // En el papel, a medio colorear: se ve lo que había antes y lo que queda después.
  nada: 'mitad',
};

export function montaje({ momento }: Estado): Montaje {
  /** Si ya se ha hecho, y la luz de lo que se está haciendo. */
  const ya = (cual: Estado['momento']): boolean => MOMENTOS.indexOf(momento) >= MOMENTOS.indexOf(cual);
  const luz = (cuanta: number, ...cuales: readonly Estado['momento'][]): number =>
    cuales.includes(momento) ? cuanta : 0;
  const deLaTanda = SUERTE_DE_CADA_UNO.slice(TANDA, TANDA + DE_UNA_VEZ).map((suerte) => LUZ_DE[suerte]);
  const de = (
    id: string,
    pieza: string | null,
    camino: readonly number[],
    ...cuando: readonly Estado['momento'][]
  ) => pista(id, pieza, { camino }, { luz: luz(0.9, ...cuando) });
  const solidos: readonly Solido[] = [
    {
      id: 'placa',
      forma: 'hoja',
      en: [0, -0.5, 0],
      material: 'laca',
      tono: -0.15,
      grosor: 0.5,
      hoja: { contorno: PLACA },
    },
    // La escena se subió una vez, antes de empezar.
    caja('escena', 'escena', [-12.1, 0, -4.3], [13.2, 0.25, 20.8], 'resina', { tono: 0.3 }),
    caja('ciudad', 'escena/objetos', [CIUDAD[0], 0.25, CIUDAD[2]], [LADO + 0.5, 0.2, LADO + 0.5], 'oxido', {
      tono: -0.55,
    }),
    ciudad(CIUDAD, ya('prueba')),
    cartel('ciudad/cuantos', 'escena/objetos', [-15.6, 0.6, 5], { renglones: ['40 000'], cuerpo: 1.5 }),
    ...camara([CIUDAD[0], CIUDAD[1] + 0.35, CIUDAD[2]], luz(0.8, 'empieza')),
    ...cajas([-8.4, 0.25, -11.5]),
    ...puntos([-15.3, 0.25, -11.8]),
    // El sombreador y lo que va escribiendo.
    caja('descarte', 'descarte', CHIP, [3.6, 0.5, 13.6], 'resina', {
      impresos: [
        letra('1ª', 1.6, [0, -2], { tinta: 'claro' }),
        letra('2ª', 1.6, [0, 1.4], { tinta: 'claro' }),
      ],
    }),
    ...lanzamiento('descarte/ayer', [CHIP[0], 0.5, -4.7], ya('prueba') ? deLaTanda : deLaTanda.map(() => 0)),
    ...lanzamiento(
      'descarte/hoy',
      [CHIP[0], 0.5, 4.5],
      deLaTanda.map(() => luz(120, 'repasa')),
    ),
    ...lista('dudosos', [4.9, 0, 3.6], EN_DUDA, ya('aparta'), luz(0.3, 'aparta')),
    ...(ya('aparta')
      ? [
          cartel(
            'dudosos/cuantos',
            'dudosos',
            [12.3, 0, 6],
            { renglones: ['9361'], cuerpo: 1.6 },
            { luz: luz(0.3, 'aparta') },
          ),
        ]
      : []),
    ...lista('visibles', [4.9, 0, -1.4], SE_DIBUJAN, ya('ordena'), luz(0.3, 'ordena')),
    ...ordenes(
      apoyado([7.4, 0, -3.3], { ...TABLERO, grados: 30 }),
      ya('ordena') ? SE_DIBUJAN : 0,
      luz(0.4, 'ordena'),
    ),
    // Lo que se pinta con ello.
    ...mazo([17.4, 0, -3.2], ya('ordena') ? SE_DIBUJAN : 1, luz(0.25, 'dibuja')),
    ...imagen(PINTADA[momento] ?? 'numeros'),
    ...piramide([19.9, 0.02, 14.2], luz(0.8, 'mide'), { luz: luz(0.2, 'mide') }),
    // Quien da la salida.
    caja('cpu', 'cpu', [-17.7, -0.5, 11], [5, 0.5, 5], 'laca', { tono: 0.2 }),
    caja('cpu/tapa', 'cpu', [-17.7, 0, 11], [4.4, 0.6, 4.4], 'aluminio', { impresos: [letra('CPU', 2.2)] }),
    cartel(
      'cpu/manda',
      'cpu',
      [-9.4, 0, 11.9],
      { renglones: ['160 órdenes', '248 bytes'], cuerpo: 1.4 },
      { luz: luz(0.3, 'empieza') },
    ),
    // Las pistas. Las que cruzan la placa entera no son de ninguna pieza: al señalarla habría que verla toda.
    ...de('manda', 'cpu', [-14.8, 8.5, -3.9, 8.5, -3.9, 6.8], 'empieza'),
    ...de('objetos', 'escena/objetos', [-5.5, -2.8, -4.7, -2.8], 'prueba'),
    ...de('cajas', 'escena/cajas', [-5.5, -9.8, -3.4, -9.8, -3.4, -7], 'prueba'),
    ...de('duda', 'descarte/ayer', [-1.1, 1.6, 0.3, 1.6], 'aparta'),
    ...de('suma', 'descarte', [-1.1, -3.9, 0.1, -3.9], 'ordena'),
    ...de('apunta', 'descarte', [-1.1, -1.4, 0.3, -1.4], 'ordena'),
    ...de('repasa', 'dudosos', [0.3, 4.6, -1.1, 4.6], 'repasa'),
    ...de('cuantas', 'orden', [14.8, -3.9, 15.7, -3.9], 'dibuja'),
    ...de('cuales', 'visibles', [9.5, -1.4, 14.7, -1.4, 14.7, -2.5, 15.7, -2.5], 'dibuja'),
    ...de('vertices', null, [-12.5, -14.7, 20.2, -14.7, 20.2, -3.2, 19.1, -3.2], 'dibuja'),
    ...de('pinta', 'dibujo', [17.4, -4.9, 17.4, -8.2], 'dibuja'),
    ...de('fondo', null, [17.4, -1.5, 17.4, 10.2], 'mide'),
    ...de('mira', null, [3.2, 13.8, -2.9, 13.8, -2.9, 6.8], 'prueba', 'repasa'),
  ];
  return conCamara(solidos, { grados: -6, altura: 42 });
}
