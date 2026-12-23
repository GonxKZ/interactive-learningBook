/**
 * Las tres colas de MLFQ, como una escalera.
 *
 * La prioridad es la altura: la cola de arriba está al fondo y en el escalón más alto, y se baja hacia quien mira. En
 * cada escalón hay una bandeja y, en su extremo, tantas varillas como decenas de milisegundos dura allí un turno. Los
 * trabajos son cartas con un tubo que se va llenando. A la derecha, un trozo de silicio para el que corre; a la
 * izquierda, el disco y el reloj del impulso.
 *
 * Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: string;
  /** Paso del recorrido en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'uno-largo-baja', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  ),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

type Cola = 'alta' | 'media' | 'baja';
type Trabajo = 'a' | 'b' | 'c';
type Sitio = Cola | 'procesador' | 'disco' | 'fuera';

interface Instante {
  readonly a: Sitio;
  readonly b: Sitio;
  readonly c: Sitio;
  /** De 0 a 1: cuánto lleva gastado de lo que se da en su cola. */
  readonly gastado: Readonly<Record<Trabajo, number>>;
  /** Vueltas que ha dado el reloj del impulso. */
  readonly vueltas: number;
}

const instante = (
  a: Sitio,
  b: Sitio,
  c: Sitio,
  [deA, deB, deC]: readonly [number, number, number],
  vueltas = 0.3,
): Instante => ({ a, b, c, gastado: { a: deA, b: deB, c: deC }, vueltas });

const EN_REPOSO = instante('baja', 'procesador', 'disco', [0.5, 0.4, 0.9]);

const HISTORIAS: Readonly<Record<string, readonly Instante[]>> = {
  'uno-largo-baja': [
    instante('alta', 'fuera', 'disco', [0, 0, 0]),
    instante('procesador', 'fuera', 'disco', [0.4, 0, 0]),
    instante('procesador', 'fuera', 'disco', [1, 0, 0]),
    instante('media', 'fuera', 'disco', [0, 0, 0]),
    instante('baja', 'fuera', 'disco', [0, 0, 0]),
  ],
  'uno-corto-adelanta': [
    instante('procesador', 'fuera', 'disco', [0.4, 0, 0]),
    instante('procesador', 'alta', 'disco', [0.5, 0, 0]),
    instante('baja', 'procesador', 'disco', [0.5, 0.3, 0]),
    instante('baja', 'fuera', 'disco', [0.5, 0.7, 0]),
    instante('procesador', 'fuera', 'disco', [0.6, 0.7, 0]),
  ],
  'uno-hace-trampa': [
    instante('baja', 'fuera', 'procesador', [0.5, 0, 0.9]),
    instante('procesador', 'fuera', 'disco', [0.6, 0, 0.9]),
    instante('baja', 'fuera', 'alta', [0.6, 0, 0.9]),
    instante('baja', 'fuera', 'procesador', [0.6, 0, 1]),
    instante('procesador', 'fuera', 'media', [0.7, 0, 0]),
  ],
  'suben-todos': [
    instante('baja', 'procesador', 'alta', [0.7, 0.5, 0.9], 0.8),
    instante('baja', 'procesador', 'alta', [0.7, 0.6, 0.9], 1),
    instante('alta', 'alta', 'alta', [0, 0, 0], 1),
    instante('procesador', 'alta', 'alta', [0.4, 0, 0], 1.1),
  ],
};

const actual = ({ recorrido, paso }: Estado): Instante =>
  (paso === null ? undefined : HISTORIAS[recorrido]?.[paso]) ?? EN_REPOSO;

const COLAS = [
  { cola: 'alta', y: 8, z: -8, decenas: 1 },
  { cola: 'media', y: 4, z: 0, decenas: 3 },
  { cola: 'baja', y: 0, z: 8, decenas: 5 },
] as const;
const PELDANO = 0.6;
const LARGO = 25;

/** Dónde queda la carta de un trabajo. Cada uno tiene su hueco en la bandeja, así que dos nunca se pisan. */
const HUECO: Readonly<Record<Trabajo, number>> = { a: 5.4, b: -0.6, c: -6.6 };
const CARTA: V3 = [5, 1, 4.4];
const EN_EL_PROCESADOR: V3 = [21, 1.4, 6];
const EN_EL_DISCO: V3 = [-22, 3, 6];
/** Los que no han llegado o ya se han ido, delante de la escalera. */
const FUERA: Readonly<Record<Trabajo, V3>> = { a: [6, 0, 17], b: [-1, 0, 17], c: [-8, 0, 17] };

function sitio(trabajo: Trabajo, donde: Sitio): V3 {
  if (donde === 'procesador') return EN_EL_PROCESADOR;
  if (donde === 'disco') return EN_EL_DISCO;
  if (donde === 'fuera') return FUERA[trabajo];
  const { y, z } = COLAS.find(({ cola }) => cola === donde) ?? COLAS[0];
  return [HUECO[trabajo], y + PELDANO + 0.2, z];
}

const impreso = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'interfaz' },
];

const ESCALERA: readonly Solido[] = COLAS.flatMap(({ cola, y, z, decenas }, lugar): readonly Solido[] => {
  const pieza = `colas/${cola}`;
  const aparte: V3 = [0, (COLAS.length - lugar) * 2, 0];
  const turno = 0.1 + lugar * 0.12;
  return [
    {
      id: `peldaño-${cola}`,
      pieza: 'colas',
      forma: 'caja',
      en: [0, 0, z],
      mide: [LARGO + 5, y + PELDANO, 8],
      material: 'carton',
      tono: -0.1 * lugar,
      turno: 0,
    },
    {
      id: `bandeja-${cola}`,
      pieza,
      forma: 'vaso',
      en: [0, y + PELDANO, z],
      mide: [LARGO, 1, 6],
      pared: 0.2,
      material: 'papel',
      tono: 0.3,
      aparte,
      turno,
    },
    {
      id: `varillas-${cola}`,
      pieza: `${pieza}/turno`,
      forma: 'cilindro',
      en: [LARGO / 2 - 1.2, y + PELDANO + 0.2, z - (decenas - 1) * 0.6],
      mide: [0.6, 3, 0.6],
      material: 'cobre',
      copias: { cuantas: [1, 1, decenas], paso: [0, 0, 1.2] },
      aparte: [aparte[0] + 3, aparte[1] + 1.5, aparte[2]],
      turno: turno + 0.05,
    },
  ];
});

const EXTREMO = -LARGO / 2 - 1;

const FLECHAS: readonly Solido[] = [
  ...[0, 1].map((lugar): Solido => {
    const [desde, hasta] = [COLAS[lugar] ?? COLAS[0], COLAS[lugar + 1] ?? COLAS[2]];
    return {
      id: `bajada-${desde.cola}`,
      pieza: 'colas/bajada',
      forma: 'hilo',
      en: [-EXTREMO, desde.y + PELDANO, desde.z + 1],
      hasta: [-EXTREMO, hasta.y + PELDANO, hasta.z - 1],
      radio: 0.18,
      arco: 2.4,
      material: 'laca',
      aparte: [4, 3, 0],
      turno: 0.5,
    };
  }),
  ...[1, 2].map((lugar): Solido => {
    const desde = COLAS[lugar] ?? COLAS[2];
    return {
      id: `subida-${desde.cola}`,
      pieza: 'impulso',
      forma: 'hilo',
      en: [EXTREMO - (lugar - 1) * 0.8, desde.y + PELDANO, desde.z],
      hasta: [EXTREMO, COLAS[0].y + PELDANO, COLAS[0].z],
      radio: 0.18,
      arco: 2 + lugar * 2,
      material: 'oro',
      aparte: [-4, 3, 0],
      turno: 0.85,
    };
  }),
];

const RELOJ: V3 = [-22, 0, -8];

function maquinas(vueltas: number): readonly Solido[] {
  return [
    {
      id: 'silicio',
      pieza: 'procesador',
      forma: 'caja',
      en: [EN_EL_PROCESADOR[0], 0, EN_EL_PROCESADOR[2]],
      mide: [9, 0.8, 9],
      material: 'silicio',
      aparte: [3, 0, 0],
      turno: 0.6,
    },
    {
      id: 'zocalo',
      pieza: 'procesador',
      forma: 'caja',
      en: [EN_EL_PROCESADOR[0], 0.8, EN_EL_PROCESADOR[2]],
      mide: [6.4, 0.6, 6.4],
      material: 'silicio',
      tono: 0.4,
      aparte: [3, 1, 0],
      turno: 0.62,
    },
    {
      id: 'caja-del-disco',
      pieza: 'disco',
      forma: 'caja',
      en: [EN_EL_DISCO[0], 0, EN_EL_DISCO[2]],
      mide: [8, 1.6, 9],
      material: 'aluminio',
      aparte: [-3, 0, 0],
      turno: 0.7,
    },
    {
      id: 'plato',
      pieza: 'disco',
      forma: 'cilindro',
      en: [EN_EL_DISCO[0], 1.6, EN_EL_DISCO[2]],
      mide: [7.2, 0.5, 7.2],
      material: 'aluminio',
      tono: 0.5,
      aparte: [-3, 2, 0],
      turno: 0.72,
    },
    {
      id: 'pie-del-reloj',
      pieza: 'impulso',
      forma: 'caja',
      en: RELOJ,
      mide: [3, 2, 3],
      material: 'carton',
      aparte: [-3, 0, 0],
      turno: 0.8,
    },
    {
      id: 'esfera-del-reloj',
      pieza: 'impulso',
      forma: 'cilindro',
      en: [RELOJ[0], 2, RELOJ[2]],
      mide: [8, 0.6, 8],
      material: 'papel',
      tono: 0.4,
      aparte: [-3, 2, 0],
      turno: 0.82,
    },
    {
      id: 'aguja-del-reloj',
      pieza: 'impulso',
      forma: 'caja',
      en: aguja(vueltas, 1.6),
      giro: [0, -360 * vueltas, 0],
      mide: [0.5, 0.4, 3.4],
      material: 'laca',
      aparte: [-3, 3.4, 0],
      turno: 0.84,
    },
  ];
}

/** El centro de la aguja cuando ha dado esas vueltas. Con cero apunta al fondo, y gira como un reloj. */
function aguja(vueltas: number, radio: number): V3 {
  const angulo = 2 * Math.PI * vueltas;
  return [RELOJ[0] + radio * Math.sin(angulo), 2.6, RELOJ[2] - radio * Math.cos(angulo)];
}

const TRABAJOS = ['a', 'b', 'c'] as const;

function trabajos(ahora: Instante): readonly Solido[] {
  return TRABAJOS.flatMap((trabajo, lugar): readonly Solido[] => {
    const en = sitio(trabajo, ahora[trabajo]);
    const aparte: V3 = [0, 9, 0];
    const turno = 0.3 + lugar * 0.04;
    const pieza = `trabajo-${trabajo}`;
    return [
      {
        id: pieza,
        pieza,
        forma: 'caja',
        en,
        mide: CARTA,
        material: 'resina',
        tono: [0.1, 0.5, -0.4][lugar] ?? 0,
        aparte,
        turno,
        impresos: impreso(trabajo.toUpperCase(), 2, [-1.1, 0]),
      },
      {
        id: `${pieza}-gastado`,
        // B acaba antes de que su cuenta importe, y en la lámina no tiene una pieza aparte.
        pieza: trabajo === 'b' ? pieza : `${pieza}/gastado`,
        forma: 'vaso',
        en: [en[0] + 1.5, en[1] + CARTA[1], en[2]],
        mide: [1.2, 2.6, 1.2],
        pared: 0.12,
        lleno: ahora.gastado[trabajo],
        material: 'vidrio',
        aparte: [0, 11, 0],
        turno: turno + 0.02,
      },
    ];
  });
}

/** Entera en la pieza de la que se habla, y un rastro en las que ya han salido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const ahora = actual(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 4, 2], distancia: 72, grados: -20, altura: 34 },
    solidos: [...ESCALERA, ...FLECHAS, ...maquinas(ahora.vueltas), ...trabajos(ahora)].map(conLuz),
  };
}
