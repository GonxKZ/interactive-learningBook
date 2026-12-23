/** Una biblioteca pequeña con su plan y sus respuestas, para los ejemplos del mapa. */
import type { IdArista } from '#dominio/compartido/identificadores.ts';
import { planificar } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Arista, Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import { carpeta, hipergrafo, obra } from '../../_pruebas/obras.ts';

const SILICIO = '01_fundamentos_calculo_y_maquina';
const CONCURRENCIA = '12_concurrencia_paralelismo_y_modelos_de_memoria';

export function hito(datos: Pick<Hito, 'id' | 'anio'> & Partial<Hito>): Hito {
  return {
    aniosDeSusFuentes: { desde: datos.anio, hasta: datos.anio },
    fechas: {},
    titulo: `Título de ${datos.id}`,
    era: '1936-2026: Todo',
    arco: 'Arco',
    carpetas: [SILICIO],
    recursos: [],
    problemaPrevio: 'Problema.',
    mecanismo: 'Mecanismo.',
    queResolvio: 'Resuelto.',
    nuevoLimite: 'Límite.',
    ...datos,
  };
}

export const responde = (id: Arista['id'], desde: Hito['id'], hacia: Hito['id']): Arista => ({
  id,
  tipo: 'problem_to_solution',
  desde,
  hacia,
  porQue: 'x',
});

/** Dos hitos del mismo asunto, sin decir que uno respondiera al otro. */
export const sigue = (id: Arista['id'], desde: Hito['id'], hacia: Hito['id']): Arista => ({
  ...responde(id, desde, hacia),
  tipo: 'related_topic',
  porQue: 'Van seguidos en la lista «Arco».',
});

const capitulo = (
  datos: Pick<Parameters<typeof planificar>[0], 'id' | 'fuentes'> & Partial<Parameters<typeof planificar>[0]>,
) =>
  planificar({
    titulo: `Capítulo ${datos.id}`,
    pregunta: `¿Pregunta de ${datos.id}?`,
    promesa: 'Sabrás.',
    bloques: ['A'],
    temas: [{ id: 'tema', compromiso: 'Algo.' }],
    prerrequisitos: [],
    terminos: [],
    ...datos,
  });

export const PLAN: readonly PlanDeVolumen[] = [
  {
    numero: 1,
    nombre: 'Silicio',
    titulo: 'Silicio',
    resumen: 'r',
    carpetas: [SILICIO],
    capitulos: [
      capitulo({ id: 'calcular', fuentes: ['turing', 'shannon'], hitos: ['ms-calculo'] }),
      capitulo({ id: 'maquina', fuentes: ['shannon', 'edvac'], lecturas: ['lamport'], hitos: ['ms-edvac'] }),
    ],
  },
  {
    numero: 6,
    nombre: 'Rendimiento',
    titulo: 'Rendimiento',
    resumen: 'r',
    carpetas: [CONCURRENCIA],
    capitulos: [capitulo({ id: 'orden', fuentes: ['lamport-copia', 'lamport'], hitos: ['ms-relojes'] })],
  },
];

export const BIBLIOTECA = (() => {
  const obras = [
    obra({ id: 'turing', anio: 1936, nivel: 'introductorio' }),
    obra({ id: 'shannon', anio: 1938, relacionados: ['turing', 'lamport'] }),
    obra({
      id: 'edvac',
      anio: 1945,
      relacionados: ['shannon', 'edvac', 'no-existe'],
      prerrequisitos: [
        { clase: 'obra', id: 'shannon' },
        { clase: 'saber', texto: 'Álgebra' },
      ],
    }),
    obra({ id: 'lamport', anio: 1978, prerrequisitos: [{ clase: 'obra', id: 'turing' }] }),
    obra({
      id: 'lamport-copia',
      copiaDe: 'lamport',
      carpeta: CONCURRENCIA,
      anio: 1978,
      relacionados: ['shannon'],
      prerrequisitos: [{ clase: 'obra', id: 'turing' }],
    }),
    obra({ id: 'herlihy', carpeta: CONCURRENCIA, anio: 1978 }),
  ];
  return {
    recursos: new Map(obras.map((una) => [una.id, una])),
    hipergrafo: hipergrafo({
      carpetas: [carpeta(SILICIO), carpeta(CONCURRENCIA)],
      hitos: [
        hito({ id: 'ms-relojes', anio: 1979, recursos: ['lamport-copia', 'lamport'] }),
        hito({ id: 'ms-calculo', anio: 1937, recursos: ['edvac', 'turing', 'shannon'] }),
        hito({ id: 'ms-edvac', anio: 1945, recursos: ['edvac'] }),
        hito({ id: 'ms-suelto', anio: 1990, recursos: ['herlihy'] }),
      ],
      aristas: [
        responde('e-1', 'ms-calculo', 'ms-edvac'),
        responde('e-2', 'ms-edvac', 'ms-relojes'),
        { ...responde('e-3', 'ms-relojes', 'ms-suelto'), tipo: 'cross_language_contrast' },
        responde('e-4', 'ms-relojes', 'ms-calculo'),
        sigue('e-11', 'ms-calculo', 'ms-relojes'),
        sigue('e-7', 'ms-relojes', 'ms-suelto'),
        sigue('e-8', 'ms-edvac', 'ms-calculo'),
      ],
    }),
  };
})();

/** La e-3 compara, y la e-4 va hacia atrás: ninguna de las dos es una respuesta. */
export const POR_QUE: ReadonlyMap<IdArista, string> = new Map([
  ['e-1', 'Había que recablear.'],
  ['e-2', 'Había que ordenar.'],
  ['e-4', 'Hacia atrás.'],
]);

/** El único capítulo que ya se puede leer. */
export const ESCRITOS: ReadonlySet<string> = new Set(['orden']);
