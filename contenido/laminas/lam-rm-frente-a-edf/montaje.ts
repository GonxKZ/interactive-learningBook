/**
 * Los dos cronogramas, uno detrás del otro y con la misma regla de 35 ms.
 *
 * Cada trabajo es un taco de papel tan largo como el rato que corre. Van en dos carriles, el de A y el de B, y lo
 * que todavía no ha corrido está tumbado. Una lámina de vidrio atraviesa los dos en el 5, que es donde se separan,
 * y otra en el 35, donde vuelven a coincidir.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'perder-el-7' | 'salvar-el-7';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const INICIAL: Estado = { recorrido: 'perder-el-7', paso: null };

type Regla = 'rm' | 'edf';

/** Lo que escribe el programa del capítulo: quién tiene el procesador en cada milisegundo. */
const CRONOGRAMA: Readonly<Record<Regla, string>> = {
  rm: 'AABBBAABBBAAB.BAABBBAABBBAABBBAABB.',
  edf: 'AABBBBAABBBBAABAABBBAABBBBAABBAABB.',
};
const FIN = 35;
const PERIODO = { A: 5, B: 7 } as const;

/** Hasta qué milisegundo ha llegado la historia en cada paso. */
const PASOS: Readonly<Record<Estado['recorrido'], readonly number[]>> = {
  'perder-el-7': [2, 5, 5, 6, 7],
  'salvar-el-7': [5, 6, 6, 8, 12],
};

const MS = 0.72;
const TABLA = 0.2;
const TUMBADO = 0.08;
const Z: Readonly<Record<Regla, number>> = { rm: -4.6, edf: 4.6 };
const CARRIL = { A: -1.5, B: 1.5 } as const;

const xDe = (ms: number): number => (ms - FIN / 2) * MS;

interface Tramo {
  readonly quien: 'A' | 'B';
  readonly desde: number;
  readonly hasta: number;
}

/** Los ratos seguidos de cada trabajo. Uno de B acaba donde llega el siguiente, aunque B siga corriendo. */
function tramosDe(cronograma: string): readonly Tramo[] {
  const tramos: Tramo[] = [];
  [...cronograma].forEach((quien, ms) => {
    if (quien !== 'A' && quien !== 'B') return;
    const ultimo = tramos.at(-1);
    if (ultimo?.quien === quien && ultimo.hasta === ms && ms % PERIODO[quien] !== 0) {
      tramos[tramos.length - 1] = { ...ultimo, hasta: ms + 1 };
    } else tramos.push({ quien, desde: ms, hasta: ms + 1 });
  });
  return tramos;
}

const rotulo = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'interfaz' },
];

const tarjeta = (id: string, texto: string, en: V3, ancho: number): Solido => ({
  id: `tarjeta-${id}`,
  pieza: id,
  forma: 'caja',
  en,
  mide: [ancho, 0.24, 2.4],
  material: 'papel',
  aparte: [0, 2.4, 0],
  turno: 0.6,
  impresos: rotulo(texto, 0.85),
});

function cronograma(regla: Regla, ahora: number): readonly Solido[] {
  const z = Z[regla];
  const numeros = (quien: 'A' | 'B', dz: number): readonly Impreso[] =>
    Array.from({ length: Math.floor(FIN / PERIODO[quien]) + 1 }, (_, cual) => ({
      texto: String(cual * PERIODO[quien]),
      en: [xDe(cual * PERIODO[quien]), dz],
      cuerpo: 0.6,
      letra: 'codigo',
    }));
  return [
    {
      id: `tabla-${regla}`,
      pieza: `cronograma-${regla}`,
      forma: 'caja',
      en: [0, 0, z],
      mide: [FIN * MS + 1.2, TABLA, 8.8],
      material: 'carton',
      impresos: [...numeros('A', -3.95), ...numeros('B', 3.6)],
    },
    ...tramosDe(CRONOGRAMA[regla]).map(({ quien, desde, hasta }): Solido => {
      const trabajo = Math.floor(desde / PERIODO.B) + 1;
      const corrido = desde < ahora;
      return {
        id: `${regla}-${quien}-${String(desde)}`,
        pieza: quien === 'A' ? `${regla}-a` : `${regla}-b${String(trabajo)}`,
        forma: 'caja',
        en: [xDe((desde + hasta) / 2), TABLA, z + CARRIL[quien]],
        mide: [(hasta - desde) * MS - 0.06, corrido ? 1.3 : TUMBADO, 2],
        material: 'papel',
        tono: quien === 'A' ? 0.15 : -0.35,
        ...(desde < ahora && ahora <= hasta ? { luz: 0.8 } : {}),
        aparte: [0, quien === 'A' ? 4 : 2.4, 0],
        turno: 0.1 + desde / 100,
        impresos: [{ texto: quien, en: [0, 0], cuerpo: 0.9 }],
      };
    }),
  ];
}

const cristal = (id: string, pieza: string, ms: number, desde: number, hasta: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en: [xDe(ms), TABLA, (desde + hasta) / 2],
  mide: [0.08, 2.6, hasta - desde],
  material: 'vidrio',
  aparte: [0, 1.6, 0],
  turno: 0.8,
});

const IZQUIERDA = -18;

const FIJOS: readonly Solido[] = [
  tarjeta('tarea-a', 'A: 2 de cada 5', [-6, 0, -11], 8),
  tarjeta('tarea-b', 'B: 4 de cada 7', [6, 0, -11], 8),
  tarjeta('regla-rm', 'más frecuente', [IZQUIERDA, 0, Z.rm], 8),
  tarjeta('regla-edf', 'plazo más cercano', [IZQUIERDA, 0, Z.edf], 9),
  // Con el plazo más cercano, el 5 cae en mitad de un taco de B. El cristal se abre ahí para dejarlo pasar.
  cristal('instante-5', 'instante-5', 5, -8.7, 5),
  cristal('instante-5-delante', 'instante-5', 5, 7.2, 8.7),
  cristal('coincidencia', 'coincidencia', FIN, -8.7, 8.7),
];

/** La marca del plazo que se pierde. Hasta el 7 está tumbada. */
const fallo = (ahora: number): Solido => ({
  id: 'fallo',
  pieza: 'rm-fallo',
  forma: 'caja',
  en: [xDe(7), TABLA, Z.rm + 3.1],
  mide: [0.5, ahora >= 7 ? 2.4 : TUMBADO, 0.7],
  material: 'cobre',
  ...(ahora === 7 ? { luz: 1 } : {}),
  aparte: [0, 3, 0],
  turno: 0.5,
});

export function montaje({ recorrido, paso }: Estado): Montaje {
  const ahora = (paso === null ? undefined : PASOS[recorrido][paso]) ?? FIN;
  return {
    metros: 0.01,
    pose: { mira: [-1.4, 0.4, -0.6], distancia: 80, grados: -8, altura: 50 },
    solidos: [...FIJOS, ...cronograma('rm', ahora), ...cronograma('edf', ahora), fallo(ahora)],
  };
}
