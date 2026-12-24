/**
 * Las tres máquinas, cada una un carril que viene hacia quien lee. Cada suceso es un poste tan alto como su marca de
 * Lamport, así que un camino que se puede seguir sube siempre. A su lado está el vector.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Maquina = 'norte' | 'sur' | 'este';
interface Suceso {
  readonly id: string;
  readonly en: Maquina;
  /** En qué sitio de su carril. Solo cuenta el orden. */
  readonly turno: number;
  readonly marca: number;
  readonly vector: readonly [number, number, number];
  /** Los sucesos que tienen que haber ocurrido justo antes. */
  readonly tras: readonly string[];
}

/** Lo que imprime `ver.py tabla`. */
const SUCESOS: readonly Suceso[] = [
  { id: 'norte/pregunta', en: 'norte', turno: 0, marca: 1, vector: [1, 0, 0], tras: [] },
  { id: 'norte/envio', en: 'norte', turno: 1, marca: 2, vector: [2, 0, 0], tras: ['norte/pregunta'] },
  { id: 'norte/errata', en: 'norte', turno: 3, marca: 3, vector: [3, 0, 0], tras: ['norte/envio'] },
  { id: 'sur/llegada', en: 'sur', turno: 2, marca: 3, vector: [2, 1, 0], tras: ['norte/envio'] },
  { id: 'sur/respuesta', en: 'sur', turno: 3, marca: 4, vector: [2, 2, 0], tras: ['sur/llegada'] },
  { id: 'sur/envio', en: 'sur', turno: 4, marca: 5, vector: [2, 3, 0], tras: ['sur/respuesta'] },
  { id: 'este/foto', en: 'este', turno: 1, marca: 1, vector: [0, 0, 1], tras: [] },
  { id: 'este/llegada', en: 'este', turno: 5, marca: 6, vector: [2, 3, 2], tras: ['sur/envio', 'este/foto'] },
  { id: 'este/gracias', en: 'este', turno: 6, marca: 7, vector: [2, 3, 3], tras: ['este/llegada'] },
];

export interface Estado {
  /** Los sucesos encendidos. */
  readonly vistos: readonly string[];
  /** Dónde está el dedo que sigue el camino. */
  readonly aqui: string | null;
  /** Dos vectores que se comparan. */
  readonly compara?: readonly [string, string];
}

export const REPOSO: Estado = { vistos: [], aqui: null };
const CAMINO = [
  'norte/pregunta',
  'norte/envio',
  'sur/llegada',
  'sur/respuesta',
  'sur/envio',
  'este/llegada',
  'este/gracias',
] as const;
const hasta = (aqui: (typeof CAMINO)[number]): Estado => ({
  aqui,
  vistos: CAMINO.slice(0, CAMINO.indexOf(aqui) + 1),
});
export const estadoDelPaso = pasosDe<Estado>({
  'de-la-pregunta-a-las-gracias': [
    hasta('norte/pregunta'),
    hasta('norte/envio'),
    hasta('sur/llegada'),
    hasta('sur/envio'),
    hasta('este/llegada'),
    hasta('este/gracias'),
  ],
  'la-errata-se-queda-sola': [
    { aqui: 'norte/errata', vistos: ['norte/errata'] },
    { aqui: 'norte/errata', vistos: ['norte/errata', 'norte/envio', 'sur/llegada'] },
    {
      aqui: 'norte/errata',
      vistos: ['norte/errata', 'norte/envio', 'sur/llegada', 'sur/respuesta'],
      compara: ['norte/errata', 'sur/respuesta'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const TURNOS = 7;
const PASO = 3.1;
const CARRIL: Readonly<Record<Maquina, number>> = { norte: -11.5, sur: 0, este: 11.5 };
const MARCA = 0.62;
const POSTE = 2.1;
const enZ = (turno: number): number => (turno - (TURNOS - 1) / 2) * PASO;
const cima = ({ en, turno, marca }: Suceso): V3 => [CARRIL[en], SUELO + marca * MARCA, enZ(turno)];

function carril(maquina: Maquina): readonly Solido[] {
  const x = CARRIL[maquina];
  const fondo = TURNOS * PASO + 0.6;
  return [
    caja(`carril-${maquina}`, maquina, [x, 0, 0], [2.9, SUELO, fondo], 'carton'),
    tarjeta(`nombre-${maquina}`, maquina, [x, 0, -fondo / 2 - 1.5], {
      renglones: [maquina],
      cuerpo: 1.5,
      ancho: 6.4,
      fondo: 2.4,
      letra: 'interfaz',
    }),
  ];
}

function suceso(uno: Suceso, { vistos, aqui, compara }: Estado): readonly Solido[] {
  const [x, y, z] = cima(uno);
  const visto = vistos.includes(uno.id);
  const mas = { aparte: [0, 1.5, 0], turno: 0.6 } as const;
  return [
    caja(`poste-${uno.id}`, uno.id, [x, SUELO, z], [POSTE, y - SUELO, POSTE], 'aluminio', {
      ...mas,
      luz: visto ? 1 : 0,
      impresos: [letra(String(uno.marca), 1.4)],
    }),
    tarjeta(
      `vector-${uno.id}`,
      uno.id,
      [x + 4.6, 0, z],
      { renglones: [`(${uno.vector.join(', ')})`], cuerpo: 0.95, ancho: 6, fondo: 1.9 },
      { ...mas, luz: compara?.includes(uno.id) === true ? 1 : aqui === uno.id ? 0.7 : 0 },
    ),
  ];
}

/** Una flecha si va de una máquina a otra. Dentro de la misma, basta con seguir el carril. */
function mensajes({ vistos }: Estado): readonly Solido[] {
  return SUCESOS.flatMap((llega) =>
    SUCESOS.filter(({ id, en }) => llega.tras.includes(id) && en !== llega.en).flatMap((sale) => {
      const [x, y, z] = cima(sale);
      const [otraX, otraY, otraZ] = cima(llega);
      return flecha(
        `mensaje-${sale.id}`,
        sale.id,
        [x + POSTE / 2 - 0.2, y, z + 0.7],
        [otraX - POSTE / 2 + 0.25, otraY, otraZ - 0.7],
        { arco: 1.6, radio: 0.13 },
        { luz: vistos.includes(sale.id) && vistos.includes(llega.id) ? 1 : 0, aparte: [0, 3.2, 0], turno: 0 },
      );
    }),
  );
}

/** El dedo que sigue el camino, a la izquierda de cada poste. */
function dedo({ aqui }: Estado): readonly Solido[] {
  const donde = SUCESOS.find(({ id }) => id === aqui);
  if (donde === undefined) return [];
  const [x, , z] = cima(donde);
  return [
    {
      id: 'el-dedo',
      forma: 'esfera',
      en: [x - 2.1, 0, z],
      mide: [1.1, 1.1, 1.1],
      material: 'dato',
      luz: 1,
      aparte: [0, 1.5, 0],
      turno: 0.6,
    },
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...(['norte', 'sur', 'este'] as const).flatMap(carril),
  ...SUCESOS.flatMap((uno) => suceso(uno, estado)),
  ...mensajes(estado),
  ...dedo(estado),
];

const MIRAR = { grados: -12, altura: 46 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
