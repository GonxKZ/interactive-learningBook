/** El ejecutor paso a paso: lo que se cuenta de cada uno y lo que tiene que cumplirse siempre. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import { alternativas, aplicar, duermeParaSiempre, iniciar, puede } from './ejecutor.ts';
import type { Accion, Configuracion, Estado } from './ejecutor.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { contar, loQueToca } from './textos.ts';

export type { Accion, Configuracion, Estado } from './ejecutor.ts';

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (!puede(antes, accion))
    return {
      estado: antes,
      sucesos: [
        { texto: antes.acabado ? 'El ejecutor ya ha acabado.' : 'Eso ahora no puede ocurrir.', piezas: [] },
      ],
    };
  const estado = aplicar(antes, accion);
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  const texto = `${contar(antes, accion)}${duermeParaSiempre(estado) ? ' Se queda dormido para siempre.' : ''}`;
  return { estado, sucesos: [{ texto, piezas: cambiadas }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-poll-y-despertar',
  iniciar,
  reducir,
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) => loQueToca(accion, estado),
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'toda tarea que espera tiene quien la devuelva a la cola',
      seCumple: ({ tareas, cola }) =>
        tareas.every(
          ({ futuro, conDespertador }, numero) =>
            futuro !== 'esperando' || conDespertador || cola.some(({ tarea }) => tarea === numero),
        ),
      exigible: ({ tareas }) => tareas.every(({ seLoGuarda }) => seLoGuarda),
    },
    {
      nombre: 'cada pregunta es la primera o viene de un aviso',
      seCumple: ({ tareas, cola }) =>
        tareas.every(
          ({ preguntas, avisos: suyos }, numero) =>
            preguntas + cola.filter(({ tarea }) => tarea === numero).length === 1 + suyos,
        ),
    },
  ],
};
