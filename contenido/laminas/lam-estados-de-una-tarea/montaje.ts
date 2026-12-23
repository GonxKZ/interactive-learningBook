/**
 * Cuatro tareas y los sitios en los que puede estar cada una.
 *
 * Los sitios son bandejas de cartón y las tareas, tarjetas de papel que conservan su identificador. Cambiar de
 * estado es cambiar de bandeja. La única que tiene cuerpo es la del procesador, que es de silicio y solo admite una
 * tarjeta. En cada momento del recorrido están las cuatro, para que se vea quién corre mientras otra duerme.
 */
import { suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'un-parpadeo' | 'expropiada';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'un-parpadeo', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => {
  const suyo = suRecorrido(REPARTOS, recorrido);
  return { recorrido: suyo, paso: suNumero(REPARTOS[suyo], paso) };
}) satisfies EstadoDelPaso<Estado>;

type Sitio =
  'en-ejecucion' | 'urgentes' | 'normales' | 'inactiva' | 'por-tiempo' | 'por-aviso' | 'suspendida';
const TAREAS = ['urgente', 'led', 'pantalla', 'inactiva'] as const;
type Tarea = (typeof TAREAS)[number];
type Reparto = Readonly<Record<Tarea, Sitio>>;

const PARPADEO: readonly Reparto[] = [
  {
    urgente: 'en-ejecucion',
    led: 'normales',
    pantalla: 'suspendida',
    inactiva: 'inactiva',
  },
  {
    urgente: 'por-aviso',
    led: 'en-ejecucion',
    pantalla: 'suspendida',
    inactiva: 'inactiva',
  },
  {
    urgente: 'por-aviso',
    led: 'por-tiempo',
    pantalla: 'suspendida',
    inactiva: 'en-ejecucion',
  },
  {
    urgente: 'por-aviso',
    led: 'por-tiempo',
    pantalla: 'suspendida',
    inactiva: 'en-ejecucion',
  },
  {
    urgente: 'por-aviso',
    led: 'normales',
    pantalla: 'suspendida',
    inactiva: 'en-ejecucion',
  },
  {
    urgente: 'por-aviso',
    led: 'en-ejecucion',
    pantalla: 'suspendida',
    inactiva: 'inactiva',
  },
];
const EXPROPIADA: readonly Reparto[] = [
  {
    urgente: 'por-aviso',
    led: 'por-tiempo',
    pantalla: 'en-ejecucion',
    inactiva: 'inactiva',
  },
  {
    urgente: 'por-aviso',
    led: 'por-tiempo',
    pantalla: 'en-ejecucion',
    inactiva: 'inactiva',
  },
  {
    urgente: 'urgentes',
    led: 'por-tiempo',
    pantalla: 'en-ejecucion',
    inactiva: 'inactiva',
  },
  {
    urgente: 'urgentes',
    led: 'por-tiempo',
    pantalla: 'normales',
    inactiva: 'inactiva',
  },
  {
    urgente: 'en-ejecucion',
    led: 'por-tiempo',
    pantalla: 'normales',
    inactiva: 'inactiva',
  },
];
/** Dónde está cada tarea en cada paso de los recorridos de la lámina. */
export const REPARTOS: Readonly<Record<Estado['recorrido'], readonly Reparto[]>> = {
  'un-parpadeo': PARPADEO,
  expropiada: EXPROPIADA,
};

const BASE = 0.3;
const BORDE = 0.25;
const TARJETA: V3 = [4.6, 0.3, 2.6];

/** El centro de cada bandeja y lo que pone. */
const BANDEJA: Readonly<Record<Sitio, { readonly x: number; readonly z: number; readonly texto: string }>> = {
  urgentes: { x: -12, z: -4.2, texto: 'prioridad 2' },
  normales: { x: -12, z: 0.8, texto: 'prioridad 1' },
  inactiva: { x: -12, z: 5.8, texto: 'prioridad 0' },
  'en-ejecucion': { x: 0, z: 0.8, texto: 'procesador' },
  'por-tiempo': { x: 12, z: -4.2, texto: 'hasta un momento' },
  'por-aviso': { x: 12, z: 0.8, texto: 'hasta un aviso' },
  suspendida: { x: 12, z: 10, texto: 'suspendida' },
};

const rotulo = (texto: string, cuerpo: number, z = 0): readonly Impreso[] => [
  { texto, en: [0, z], cuerpo, letra: 'interfaz' },
];

const tablero = (id: string, pieza: string, en: V3, mide: V3, texto: string): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide,
  material: 'carton',
  impresos: rotulo(texto, 0.9, -mide[2] / 2 + 0.9),
});

function bandeja(sitio: Sitio, avisado: boolean): Solido {
  const { x, z, texto } = BANDEJA[sitio];
  const suelta = sitio === 'en-ejecucion' || sitio === 'suspendida';
  return {
    id: `bandeja-${sitio}`,
    pieza: sitio,
    forma: 'caja',
    en: [x, suelta ? 0 : BASE, z],
    mide: [sitio === 'en-ejecucion' ? 7 : 6.4, suelta ? BASE + BORDE : BORDE, 4.4],
    material: sitio === 'en-ejecucion' ? 'silicio' : 'carton',
    tono: sitio === 'en-ejecucion' ? 0 : 0.2,
    ...(avisado ? { luz: 0.8 } : {}),
    // Más alto taparía el nombre de su tablero.
    aparte: [0, suelta ? 0 : 1, 0],
    turno: 0.6,
    impresos: [
      {
        texto,
        en: [0, 1.65],
        cuerpo: 0.62,
        tinta: sitio === 'en-ejecucion' ? 'claro' : 'tinta',
        letra: 'interfaz',
      },
    ],
  };
}

const NOMBRE: Readonly<Record<Tarea, string>> = {
  urgente: 'urgente',
  led: 'LED',
  pantalla: 'pantalla',
  inactiva: 'inactiva',
};

const tarjeta = (tarea: Tarea, sitio: Sitio): Solido => ({
  id: `tarea-${tarea}`,
  pieza: sitio,
  forma: 'caja',
  en: [BANDEJA[sitio].x, BASE + BORDE, BANDEJA[sitio].z - 0.5],
  mide: TARJETA,
  material: 'papel',
  tono: tarea === 'inactiva' ? -0.2 : 0.2,
  ...(sitio === 'en-ejecucion' ? { luz: 0.7 } : {}),
  aparte: [0, 3.4, 0],
  turno: 0.2,
  impresos: rotulo(NOMBRE[tarea], 0.95),
});

const SITIOS = [
  'en-ejecucion',
  'urgentes',
  'normales',
  'inactiva',
  'por-tiempo',
  'por-aviso',
  'suspendida',
] as const satisfies readonly Sitio[];

const flecha = (id: string, pieza: string, en: V3, hasta: V3): Solido => ({
  id: `camino-${id}`,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.09,
  arco: 2.6,
  material: 'cobre',
});

const FIJOS: readonly Solido[] = [
  tablero('lista', 'lista', [-12, 0, 0.1], [8, BASE, 18], 'lista'),
  tablero('bloqueada', 'bloqueada', [12, 0, -2.4], [8, BASE, 13], 'bloqueada'),
  flecha('elegir', 'lista', [-7.9, BASE, 2.2], [-3.6, BASE, 2.2]),
  flecha('quitar', 'en-ejecucion', [-3.6, BASE, -0.8], [-7.9, BASE, -0.8]),
  flecha('esperar', 'en-ejecucion', [3.6, BASE, 0.8], [7.9, BASE, 0.8]),
  flecha('despertar', 'bloqueada', [8, BASE, -7.8], [-8, BASE, -7.8]),
];

const reloj = (suena: boolean): Solido => ({
  id: 'tic',
  pieza: 'tic',
  forma: 'cilindro',
  en: [0, 0, -5.6],
  mide: [4, suena ? 1.4 : 0.6, 4],
  material: 'papel',
  ...(suena ? { luz: 1 } : {}),
  aparte: [0, 2, 0],
  turno: 0.8,
  impresos: rotulo('tic', 1.1),
});

export function montaje({ recorrido, paso }: Estado): Montaje {
  const cual = paso ?? 0;
  const reparto = REPARTOS[recorrido][cual] ?? PARPADEO[0];
  const suena = recorrido === 'un-parpadeo' && cual === 3;
  // El dato que esperaba la urgente llega a su bandeja antes de que nadie la mueva.
  const llegaElDato = recorrido === 'expropiada' && cual === 1;
  return {
    metros: 0.01,
    pose: { mira: [0, 0.4, 0.6], distancia: 82, grados: -6, altura: 50 },
    solidos: [
      ...FIJOS,
      ...SITIOS.map((sitio) => bandeja(sitio, sitio === 'por-aviso' && llegaElDato)),
      ...(reparto === undefined ? [] : TAREAS.map((tarea) => tarjeta(tarea, reparto[tarea]))),
      reloj(suena),
    ],
  };
}
