/** Suma hilos de uno en uno y dice cuánto rinden, según lo que cuesta esperar turno y ponerse de acuerdo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { ajuste, conCambio, costeCon, desvio, partida, rinden } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { cifra, coeficiente, narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

const loQueCambia = (antes: Estado, despues: Estado): readonly IdPieza[] =>
  piezas(despues).filter(
    (id) => JSON.stringify(examinar(antes, id)) !== JSON.stringify(examinar(despues, id)),
  );

const distancia = (estado: Estado): number | null => (estado.medidos.length === 0 ? null : desvio(estado));

function otroHilo(estado: Estado): Paso {
  if (estado.hilos >= estado.hasta) return { estado, sucesos: [{ tipo: 'se-acabo', hilos: estado.hilos }] };
  const nuevo = { ...estado, hilos: estado.hilos + 1 };
  const [antes, ahora] = [cifra(rinden(estado)), cifra(rinden(nuevo))];
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'otro-hilo',
        hilos: nuevo.hilos,
        coste: costeCon(nuevo, nuevo.hilos),
        rinden: rinden(nuevo),
        cambia: antes === ahora ? 'igual' : rinden(nuevo) > rinden(estado) ? 'sube' : 'baja',
        trabajo: nuevo.trabajo,
        cambian: loQueCambia(estado, nuevo),
      },
    ],
  };
}

function mover(estado: Estado, { cual, en }: Extract<Accion, { tipo: 'mover' }>): Paso {
  const nuevo = conCambio(estado, cual, en);
  if (nuevo[cual] === estado[cual]) return { estado, sucesos: [{ tipo: 'no-se-mueve', cual }] };
  return {
    estado: nuevo,
    sucesos: [
      { tipo: 'movido', cual, a: nuevo[cual], desvio: distancia(nuevo), cambian: loQueCambia(estado, nuevo) },
    ],
  };
}

function ajustar(estado: Estado): Paso {
  if (estado.medidos.length === 0) return { estado, sucesos: [{ tipo: 'sin-medidas' }] };
  const coeficientes = ajuste(estado.medidos);
  const nuevo = { ...estado, ...coeficientes };
  return {
    estado: nuevo,
    sucesos: [{ tipo: 'ajustada', coeficientes, desvio: desvio(nuevo), cambian: loQueCambia(estado, nuevo) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-escalabilidad',
  iniciar: partida,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'otro-hilo':
        return otroHilo(estado);
      case 'mover':
        return mover(estado, accion);
      case 'ajustar':
        return ajustar(estado);
    }
  },
  siguiente: ({ hilos, hasta }) => (hilos < hasta ? { tipo: 'otro-hilo' } : null),
  describir: (accion) => {
    switch (accion.tipo) {
      case 'otro-hilo':
        return 'Poner otro hilo';
      case 'mover':
        return `${accion.en > 0 ? 'Subir' : 'Bajar'} ${accion.cual === 'sigma' ? 'σ' : 'κ'} ${coeficiente(
          Math.abs(accion.en),
        )}`;
      case 'ajustar':
        return 'Buscar los que mejor encajan con lo medido';
    }
  },
  reloj: { momento: ({ hilos }) => hilos, describir: (hilos) => (hilos === 1 ? '1 hilo' : `${hilos} hilos`) },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Nunca rinden más que los hilos que hay',
      seCumple: (estado) => rinden(estado) <= estado.hilos + 1e-9,
    },
    {
      nombre: 'Un hilo solo rinde como uno',
      seCumple: (estado) => Math.abs(rinden(estado, 1) - 1) < 1e-9,
    },
    {
      nombre: 'Solo ponerse de acuerdo puede hacer que un hilo más estorbe',
      seCumple: (estado) =>
        estado.kappa > 0 || estado.hilos === 1 || rinden(estado) >= rinden(estado, estado.hilos - 1) - 1e-9,
    },
  ],
};
