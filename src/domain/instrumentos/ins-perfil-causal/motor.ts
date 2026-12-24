/** Cuánto baja lo que dura una ronda al acelerar uno de sus hilos, de verdad o parando a los demás. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { acabada, conHilo, leToca, libreEn, momento, parado, partida, pausas, tramosDe } from './estado.ts';
import type { Accion, Configuracion, Estado, Hilo, Nombre, Tramo } from './estado.ts';
import { narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

const loQueCambia = (antes: Estado, despues: Estado): readonly IdPieza[] =>
  piezas(despues).filter((id) => {
    const una = examinar(antes, id);
    const otra = examinar(despues, id);
    return una?.valor !== otra?.valor || una?.explicacion !== otra?.explicacion;
  });

function ponerTramo(estado: Estado, hilo: Hilo, tipo: Tramo['tipo'], ms: number): Paso {
  const desde = libreEn(hilo);
  const tramo: Tramo = { tipo, desde, hasta: desde + ms };
  const nuevo = conHilo(estado, { ...hilo, tramos: [...hilo.tramos, tramo] });
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'tramo',
        hilo: hilo.nombre,
        tramo,
        perdonado: tipo === 'parado' ? (estado.perdon?.a ?? null) : null,
        cambian: loQueCambia(estado, nuevo),
      },
    ],
  };
}

function seguir(estado: Estado): Paso {
  const hilo = leToca(estado);
  if (hilo === null) return { estado, sucesos: [{ tipo: 'se-acabo' }] };
  // El perdonado no se para nunca. Los demás pagan al acabar cada trozo lo que se deba hasta entonces.
  const debe = hilo.nombre === estado.perdon?.a ? 0 : pausas(estado, libreEn(hilo)) - parado(hilo);
  if (debe > 0) return ponerTramo(estado, hilo, 'parado', debe);
  if (tramosDe(hilo, 'trabaja').length < hilo.trozos) return ponerTramo(estado, hilo, 'trabaja', hilo.dura);
  const nuevo = conHilo(estado, { ...hilo, acabado: true });
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'acaba',
        hilo: hilo.nombre,
        en: libreEn(hilo),
        ronda: acabada(nuevo) ? { dura: momento(nuevo), pausas: pausas(nuevo) } : null,
        cambian: loQueCambia(estado, nuevo),
      },
    ],
  };
}

function mejorar(estado: Estado, nombre: Nombre): Paso {
  const hilo = estado.hilos.find((uno) => uno.nombre === nombre);
  if (hilo === undefined || acabada(estado)) return { estado, sucesos: [{ tipo: 'se-acabo' }] };
  if (hilo.dura === 1) return { estado, sucesos: [{ tipo: 'no-da-mas', hilo: nombre }] };
  const dura = hilo.dura - 1;
  const nuevo = { ...conHilo(estado, { ...hilo, dura }), mejoras: estado.mejoras + 1 };
  return {
    estado: nuevo,
    sucesos: [{ tipo: 'mejorada', hilo: nombre, dura, cambian: loQueCambia(estado, nuevo) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-perfil-causal',
  iniciar: partida,
  reducir: (estado, accion) => (accion.tipo === 'seguir' ? seguir(estado) : mejorar(estado, accion.hilo)),
  siguiente: (estado) => (acabada(estado) ? null : { tipo: 'seguir' }),
  describir: (accion) =>
    accion.tipo === 'seguir' ? 'Seguir con la ronda' : `Quitar 1 ms a cada trozo de ${accion.hilo}`,
  reloj: { momento, describir: (ms) => `ms ${ms}` },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Cada hilo hace una cosa detrás de otra, sin huecos',
      seCumple: ({ hilos }) =>
        hilos.every(({ tramos }) =>
          tramos.every(({ desde, hasta }, i) => desde === (tramos[i - 1]?.hasta ?? 0) && hasta > desde),
        ),
    },
    {
      nombre: 'Al que se le perdona tiempo no se para',
      seCumple: ({ perdon, hilos }) => hilos.every((hilo) => hilo.nombre !== perdon?.a || parado(hilo) === 0),
    },
    {
      nombre: 'Nadie se para más de lo que se ha perdonado',
      seCumple: (estado) => estado.hilos.every((hilo) => parado(hilo) <= pausas(estado)),
    },
  ],
};
