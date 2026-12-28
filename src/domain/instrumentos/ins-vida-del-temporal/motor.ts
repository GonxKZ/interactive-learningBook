/** Un faro que se enciende en una línea, y hasta cuándo dura según cómo se guarde. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { describirMomento, narrar } from './textos.ts';
import { apagado, comoEstaF, encendido, momentosDe } from './vidas.ts';

const siguienteMomento = (estado: Estado) => momentosDe(estado)[estado.pasados] ?? null;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-vida-del-temporal',
  iniciar: ({ forma, edicion }) => ({ forma, edicion, pasados: 0 }),
  reducir: (estado) => {
    const momento = siguienteMomento(estado);
    if (momento === null) return { estado, sucesos: [{ tipo: 'acabado' }] };
    const despues: Estado = { ...estado, pasados: estado.pasados + 1 };
    const { forma, edicion } = estado;
    return {
      estado: despues,
      sucesos: [
        {
          tipo: 'pasa',
          momento,
          forma,
          edicion,
          encendido: encendido(despues),
          seApaga: !apagado(estado) && apagado(despues),
        },
      ],
    };
  },
  siguiente: (estado) => (siguienteMomento(estado) === null ? null : { tipo: 'seguir' }),
  describir: (_, estado) => {
    const momento = siguienteMomento(estado);
    return momento === null ? 'No queda nada por hacer' : describirMomento(momento, estado.forma);
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'al acabar no queda ningún faro encendido',
      seCumple: (estado) => estado.pasados < momentosDe(estado).length || apagado(estado),
    },
    {
      nombre: 'nadie se queda ligado a un faro apagado',
      seCumple: (estado) => comoEstaF(estado) !== 'colgando',
      // Es lo que pasa cuando hay algo en medio que el compilador no ve, y lo que viene a enseñar.
      exigible: ({ forma, edicion }) =>
        !(['funcion', 'parentesis', 'new'].includes(forma) || (forma === 'bucle' && edicion === 'cpp20')),
    },
  ],
};
