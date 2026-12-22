/**
 * Un relé levantado del papel, con la pila y el interruptor que lo accionan delante.
 *
 * La lámina gira sobre su extremo sujeto. Arriba toca el contacto de reposo y abajo, el de trabajo y el núcleo. Las
 * medidas no son las de ningún relé, pero encajan: el hierro queda justo donde llega la lámina al bajar.
 *
 * Una unidad es un milímetro.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** El interruptor de la pila, que lo cierra una mano u otro relé. */
  readonly cerrado: boolean;
  /** Si circula corriente por la bobina. */
  readonly corriente: boolean;
  /** Si el hierro es un imán. */
  readonly iman: boolean;
  /** De 0, arriba, a 1, abajo. A mitad de camino no toca ningún contacto. */
  readonly bajada: number;
}

export const REPOSO: Estado = { cerrado: false, corriente: false, iman: false, bajada: 0 };

/** Ya no toca el contacto de arriba y todavía no ha llegado al de abajo. */
const POR_EL_AIRE = 0.5;

/** Un estado por cada paso escrito en la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  accionar: [
    { cerrado: true, corriente: false, iman: false, bajada: 0 },
    { cerrado: true, corriente: true, iman: false, bajada: 0 },
    { cerrado: true, corriente: true, iman: true, bajada: 0 },
    { cerrado: true, corriente: true, iman: true, bajada: 0.25 },
    { cerrado: true, corriente: true, iman: true, bajada: POR_EL_AIRE },
    { cerrado: true, corriente: true, iman: true, bajada: 1 },
  ],
  soltar: [
    { cerrado: true, corriente: true, iman: true, bajada: 1 },
    { cerrado: false, corriente: false, iman: true, bajada: 1 },
    { cerrado: false, corriente: false, iman: false, bajada: 1 },
    { cerrado: false, corriente: false, iman: false, bajada: POR_EL_AIRE },
    REPOSO,
  ],
};

/** Cómo está en cada paso de los recorridos de la lámina, contados desde 0. Uno que no conoce es un error. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const estado = PASOS[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return estado;
}

/** Por dónde sale la corriente del segundo circuito, si sale por alguno. */
export const contactoQueToca = ({ bajada }: Estado): 'reposo' | 'trabajo' | null => {
  if (bajada === 0) return 'reposo';
  return bajada === 1 ? 'trabajo' : null;
};

type DeQuien = Pick<Solido, 'aparte' | 'pieza' | 'turno'>;

const BASE = 2;
const BISAGRA: V3 = [-18, 21, 0];
const LARGO = 32;
const GRUESO = 0.8;
const GRADOS = 3;
/** A qué altura cuelga el muelle. */
const PERCHA = BISAGRA[1] + 11;

/** Cuánto sube, desde la bisagra, el punto de la lámina que está a esa distancia de ella. */
const subeA = (distancia: number, grados: number): number =>
  BISAGRA[1] + distancia * Math.sin((grados * Math.PI) / 180);
/** De inclinada hacia arriba a inclinada otro tanto hacia abajo. */
const inclinacion = (bajada: number): number => GRADOS * (1 - 2 * bajada);

/** Lo alto que llega el hierro: justo hasta tocar la lámina cuando está abajo. */
const CIMA = subeA(-BISAGRA[0], -GRADOS);
const VUELTAS = 14;

const DEL_NUCLEO: DeQuien = { pieza: 'nucleo', aparte: [0, 8, 0], turno: 0.5 };
const DE_LA_BOBINA: DeQuien = { pieza: 'bobina' };
const DEL_QUE_MANDA: DeQuien = { pieza: 'circuito-que-manda', aparte: [0, 0, 4], turno: 0.8 };
const DE_LA_LAMINA: DeQuien = { pieza: 'lamina-movil', aparte: [0, 14, 0], turno: 0.25 };
const DEL_MUELLE: DeQuien = { pieza: 'muelle', aparte: [-7, 14, 0], turno: 0 };

const FIJOS: readonly Solido[] = [
  { id: 'peana', forma: 'caja', en: [2, 0, 4], mide: [58, BASE, 36], material: 'plastico', tono: -0.4 },
  {
    id: 'soporte',
    forma: 'caja',
    en: [BISAGRA[0], BASE, 0],
    mide: [2.4, BISAGRA[1] - BASE, 7],
    material: 'aluminio',
  },
  {
    ...DEL_MUELLE,
    id: 'percha',
    forma: 'caja',
    en: [BISAGRA[0], BASE, -5],
    mide: [2, PERCHA - BASE, 2],
    material: 'aluminio',
  },
  {
    ...DEL_MUELLE,
    id: 'percha-brazo',
    forma: 'caja',
    en: [-14, PERCHA, -2.4],
    mide: [10, 1, 7.2],
    material: 'aluminio',
  },
  {
    ...DEL_QUE_MANDA,
    id: 'pila',
    forma: 'cilindro',
    en: [-20, BASE + 3.4, 17],
    giro: [0, 0, -90],
    mide: [6.6, 13, 6.6],
    material: 'plastico',
    tono: 0.3,
  },
  {
    ...DEL_QUE_MANDA,
    id: 'pila-polo',
    forma: 'cilindro',
    en: [-7, BASE + 3.4, 17],
    giro: [0, 0, -90],
    mide: [2.2, 1.2, 2.2],
    material: 'estaño',
  },
  {
    ...DEL_QUE_MANDA,
    id: 'interruptor-base',
    forma: 'caja',
    en: [5, BASE, 17],
    mide: [12, 1.4, 4.4],
    material: 'ceramica',
  },
];

/** Cables por los que pasa la misma corriente, de un punto al siguiente. */
const cable = (id: string, puntos: readonly V3[], luz: number, quien: DeQuien): readonly Solido[] =>
  puntos.slice(1).map((hasta, i) => ({
    ...quien,
    id: `${id}-${String(i)}`,
    forma: 'hilo',
    en: puntos[i] ?? hasta,
    hasta,
    radio: 0.45,
    material: 'cobre',
    luz,
  }));

function queManda({ cerrado, corriente }: Estado): readonly Solido[] {
  const luz = corriente ? 1 : 0;
  return [
    {
      ...DEL_QUE_MANDA,
      id: 'interruptor-palanca',
      forma: 'hilo',
      en: [0.5, BASE + 1.8, 17],
      hasta: cerrado ? [9.5, BASE + 1.8, 17] : [7.6, BASE + 7, 17],
      radio: 0.6,
      material: 'cobre',
      luz,
    },
    ...cable(
      'de-la-pila-al-interruptor',
      [
        [-5.8, BASE + 3.4, 17],
        [0.5, BASE + 1.8, 17],
      ],
      luz,
      DEL_QUE_MANDA,
    ),
    ...cable(
      'del-interruptor-a-la-bobina',
      [
        [9.5, BASE + 1.8, 17],
        [9.5, BASE + 0.8, 7],
        [4.6, BASE + 1.4, 2],
      ],
      luz,
      DEL_QUE_MANDA,
    ),
    ...cable(
      'de-la-bobina-a-la-pila',
      [
        [-4.6, BASE + 1.4, 2],
        [-13, BASE + 0.8, 8],
        [-20.4, BASE + 3.4, 17],
      ],
      luz,
      DEL_QUE_MANDA,
    ),
  ];
}

const electroiman = ({ corriente, iman }: Estado): readonly Solido[] => [
  {
    ...DE_LA_BOBINA,
    id: 'vueltas',
    forma: 'cilindro',
    en: [0, BASE + 0.6, 0],
    mide: [10.4, 1, 10.4],
    material: 'cobre',
    copias: { cuantas: [1, VUELTAS, 1], paso: [1, 1.08, 1] },
    luz: corriente ? 0.8 : 0,
  },
  {
    ...DEL_NUCLEO,
    id: 'nucleo',
    forma: 'cilindro',
    en: [0, BASE, 0],
    mide: [5, CIMA - BASE, 5],
    material: 'tungsteno',
    luz: iman ? 1 : 0,
  },
];

const ESPIRAS = 6;
const POR_ESPIRA = 8;

/** El muelle, enroscado entre la percha y la lámina: se estira cuando ella baja. */
function muelle(abajo: number): readonly Solido[] {
  const [x, arriba] = [-10, PERCHA];
  const trozos = ESPIRAS * POR_ESPIRA;
  const punto = (i: number): V3 => {
    const angulo = (2 * Math.PI * i) / POR_ESPIRA;
    return [x + 1.5 * Math.cos(angulo), arriba + ((abajo - arriba) * i) / trozos, 1.5 * Math.sin(angulo)];
  };
  return Array.from({ length: trozos }, (_, i) => ({
    ...DEL_MUELLE,
    id: `muelle-${String(i)}`,
    forma: 'hilo',
    en: punto(i),
    hasta: punto(i + 1),
    radio: 0.28,
    material: 'aluminio',
  }));
}

function movil(estado: Estado): readonly Solido[] {
  const grados = inclinacion(estado.bajada);
  const radianes = (grados * Math.PI) / 180;
  const luz = contactoQueToca(estado) === null ? 0 : 0.7;
  return [
    {
      ...DE_LA_LAMINA,
      id: 'lamina',
      forma: 'caja',
      en: [BISAGRA[0] + (LARGO / 2) * Math.cos(radianes), subeA(LARGO / 2, grados), 0],
      giro: [0, 0, grados],
      mide: [LARGO, GRUESO, 6],
      material: 'aluminio',
      tono: 0.3,
      luz,
    },
    ...cable(
      'llega-a-la-lamina',
      [
        [-26, BASE + 0.6, -6],
        [-24, BISAGRA[1] - 4, -3],
        [BISAGRA[0], BISAGRA[1] + 0.4, 0],
      ],
      luz,
      DE_LA_LAMINA,
    ),
    ...muelle(subeA(8, grados) + GRUESO),
  ];
}

const PUNTA = BISAGRA[0] + LARGO - 1.6;

/** Un contacto: la gota de metal que se toca, el brazo que la sujeta, su poste y el cable que se va. */
function contacto(cual: 'reposo' | 'trabajo', toca: boolean): readonly Solido[] {
  const arriba = cual === 'reposo';
  const quien: DeQuien = {
    pieza: `contacto-de-${cual}`,
    aparte: [6, arriba ? 5 : 0, 0],
    turno: arriba ? 0.6 : 0.7,
  };
  const altura = arriba ? subeA(LARGO - 1.6, GRADOS) + GRUESO : subeA(LARGO - 1.6, -GRADOS) - 1.1;
  const brazo = arriba ? altura + 1.1 : altura - 0.8;
  const poste = arriba ? 24 : 20.5;
  const luz = toca ? 0.9 : 0;
  return [
    {
      ...quien,
      id: `${cual}-gota`,
      forma: 'cilindro',
      en: [PUNTA, altura, 0],
      mide: [2.4, 1.1, 2.4],
      material: 'oro',
      luz,
    },
    {
      ...quien,
      id: `${cual}-brazo`,
      forma: 'caja',
      en: [(PUNTA + poste) / 2, brazo, 0],
      mide: [poste - PUNTA + 2, 0.8, 3],
      material: 'cobre',
      luz,
    },
    {
      ...quien,
      id: `${cual}-poste`,
      forma: 'caja',
      en: [poste, BASE, 0],
      mide: [1.8, brazo - BASE, 4],
      material: 'ceramica',
    },
    ...cable(
      `${cual}-se-va`,
      [
        [poste + 0.9, brazo + 0.4, 0],
        [poste + 3, BASE + 0.6, arriba ? -4 : 4],
        [31, BASE + 0.6, arriba ? -8 : 8],
      ],
      luz,
      quien,
    ),
  ];
}

export function montaje(estado: Estado): Montaje {
  const toca = contactoQueToca(estado);
  return {
    metros: 1e-3,
    pose: { mira: [3, 15.1, 1.8], distancia: 147, grados: -24, altura: 26 },
    solidos: [
      ...FIJOS,
      ...queManda(estado),
      ...electroiman(estado),
      ...movil(estado),
      ...contacto('reposo', toca === 'reposo'),
      ...contacto('trabajo', toca === 'trabajo'),
    ],
  };
}
