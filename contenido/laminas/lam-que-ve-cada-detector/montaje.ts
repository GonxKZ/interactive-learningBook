/**
 * Seis detectores puestos uno detrás de otro, y catorce errores que intentan pasar.
 *
 * Cada detector es una hoja de cartón de pie con una fila de ventanas, una por error. Está abierta si no lo ve y
 * tapada si lo ve. Los errores salen del fondo en hilos paralelos, cada uno de un taco con su nombre, y cada hilo
 * termina en la primera hoja que lo para. Los que llegan delante son los que nadie ha visto. Al quitar una hoja se ve
 * cuántos dependían solo de ella.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso, SinCambio } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { DETECTORES, ERRORES, loVe } from './matriz.ts';
import type { Detector, Fallo } from './matriz.ts';

export interface Estado {
  /** Los detectores que están puestos. */
  readonly puestos: readonly Detector[];
}

export const REPOSO: Estado = { puestos: DETECTORES.map(({ id }) => id) };

const sin = (quitado: Detector): Estado => ({ puestos: REPOSO.puestos.filter((uno) => uno !== quitado) });
const PASOS_DE = {
  'los-que-pasan': [REPOSO, REPOSO, REPOSO],
  'los-de-uno-solo': [sin('memcheck'), sin('asan'), sin('ubsan'), sin('tsan'), sin('tysan')],
} as const;
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS_DE[suRecorrido(PASOS_DE, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

export const SIN_CAMBIO: SinCambio = {
  'los-que-pasan': 'Están puestas todas las hojas, y estos tres errores las atraviesan igual.',
};

const PASO = 3;
const ENTRE_HOJAS = 5;
const ANCHO = ERRORES.length * PASO + 2;
const ALTO = 6;
const VENTANA = 3;
const FONDO = -((DETECTORES.length - 1) / 2) * ENTRE_HOJAS;
const SALIDA = FONDO - 5;
const LLEGADA = -FONDO + 6;
/** Lo que levantan del suelo los tacos con los nombres, para que la última hoja no los tape. */
const ALTO_DEL_TACO = 4;

const xDe = (error: Fallo): number =>
  (ERRORES.findIndex(({ id }) => id === error) - (ERRORES.length - 1) / 2) * PASO;
const zDe = (detector: Detector): number =>
  FONDO + DETECTORES.findIndex(({ id }) => id === detector) * ENTRE_HOJAS;

/** El primer detector de los puestos que para un error, o `null` si pasa por todos. */
export function quienLoPara(error: Fallo, puestos: readonly Detector[]): Detector | null {
  return DETECTORES.find(({ id }) => puestos.includes(id) && loVe(id, error))?.id ?? null;
}

const rectangulo = (
  x: number,
  z: number,
  ancho: number,
  alto: number,
): readonly (readonly [number, number])[] => [
  [x - ancho / 2, z - alto / 2],
  [x + ancho / 2, z - alto / 2],
  [x + ancho / 2, z + alto / 2],
  [x - ancho / 2, z + alto / 2],
];

function hojaDe(detector: Detector): readonly Solido[] {
  const nombre = DETECTORES.find(({ id }) => id === detector)?.nombre ?? detector;
  const puesto = DETECTORES.findIndex(({ id }) => id === detector);
  return [
    {
      id: `hoja-${detector}`,
      pieza: detector,
      forma: 'hoja',
      en: [0, 0, zDe(detector)],
      giro: [90, 0, 0],
      hoja: {
        contorno: rectangulo(0, -ALTO / 2, ANCHO, ALTO),
        huecos: ERRORES.filter(({ id }) => !loVe(detector, id)).map(({ id }) =>
          rectangulo(xDe(id), -VENTANA, 1.7, 1.7),
        ),
        impresos: [{ texto: nombre, en: [-ANCHO / 2 + 4.5, -ALTO + 0.8], cuerpo: 0.9 }],
      },
      grosor: 0.12,
      material: 'carton',
      tono: puesto % 2 === 0 ? 0 : -0.2,
      aparte: [0, puesto * 1.6, 0],
      turno: 1 - puesto / DETECTORES.length,
    },
  ];
}

function errorDe(error: Fallo, puestos: readonly Detector[]): readonly Solido[] {
  const x = xDe(error);
  const quien = quienLoPara(error, puestos);
  const hasta = quien === null ? LLEGADA : zDe(quien) - 0.2;
  const nombre = ERRORES.find(({ id }) => id === error)?.corto ?? error;
  return [
    {
      id: `tarjeta-${error}`,
      pieza: error,
      forma: 'caja',
      en: [x, 0, SALIDA - 4],
      mide: [8, ALTO_DEL_TACO, 2.4],
      giro: [0, 90, 0],
      material: 'papel',
      impresos: [{ texto: nombre, en: [0, 0], cuerpo: 0.75 }],
    },
    {
      id: `hilo-${error}`,
      pieza: error,
      forma: 'hilo',
      en: [x, VENTANA, SALIDA],
      hasta: [x, VENTANA, hasta],
      radio: 0.08,
      material: 'cobre',
    },
    {
      id: `final-${error}`,
      pieza: error,
      forma: 'esfera',
      en: [x, VENTANA - 0.45, hasta],
      mide: [0.9, 0.9, 0.9],
      material: quien === null ? 'dato' : 'cobre',
      luz: quien === null ? 1 : 0,
    },
  ];
}

export const montaje = ({ puestos }: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 1, 0], distancia: 74, grados: -32, altura: 34 },
  solidos: [
    ...DETECTORES.filter(({ id }) => puestos.includes(id)).flatMap(({ id }) => hojaDe(id)),
    ...ERRORES.flatMap(({ id }) => errorDe(id, puestos)),
  ],
});
