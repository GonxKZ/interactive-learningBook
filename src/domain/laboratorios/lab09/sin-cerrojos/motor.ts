/** Motor de la mesa `lab09/sin-cerrojos`: pilas y colas que nadie cierra, y cuándo se puede borrar un nodo. */
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import { loQueCambia } from './cambios.ts';
import { ponerEnFila } from './historia.ts';
import {
  alcanzables,
  avanzar,
  conRegion,
  iniciar,
  nodoEn,
  operacionDe,
  pasosDe,
  quienImpide,
  recoger,
} from './maquina.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './textos.ts';
import type { Accion, Configuracion, Direccion, Estado, Motivo, Suceso, Turno } from './tipos.ts';

const rechazar = (estado: Estado, hilo: number, motivo: Motivo): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', hilo, motivo }],
});

/** El primer suceso del paso lleva también lo que cambia sin que se cuente. */
function conLoQueCambia(antes: Estado, { estado, sucesos }: Transicion<Estado, Suceso>) {
  const ademas = loQueCambia(antes, estado);
  return { estado, sucesos: sucesos.map((suceso, orden) => (orden === 0 ? { ...suceso, ademas } : suceso)) };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { rotura, marcha, retirados } = estado;
  const hilo = accion.tipo === 'avanzar' ? accion.hilo : 0;
  if (rotura !== null) return rechazar(estado, hilo, { tipo: 'roto', rotura });
  if (accion.tipo === 'recoger') {
    const esperan = [...new Set(retirados.flatMap((retirado) => quienImpide(estado, retirado)))].sort();
    const recogida = recoger(estado);
    return recogida === null
      ? rechazar(estado, 0, { tipo: 'nada-que-recoger', esperan })
      : conLoQueCambia(estado, recogida);
  }
  const avance = avanzar(estado, hilo);
  return avance === null
    ? rechazar(estado, hilo, { tipo: marcha[hilo - 1] === undefined ? 'no-hay-hilo' : 'terminado' })
    : conLoQueCambia(estado, avance);
}

function alternativas(estado: Estado): readonly Accion[] {
  if (estado.rotura !== null) return [];
  const pueden = estado.marcha.flatMap((_, orden): readonly Accion[] =>
    operacionDe(estado, orden + 1) === undefined ? [] : [{ tipo: 'avanzar', hilo: orden + 1 }],
  );
  return recoger(estado) === null ? pueden : [...pueden, { tipo: 'recoger' }];
}

/** Si un hilo ha llegado ya hasta donde tenía que llegar en su turno. */
function haLlegado(estado: Estado, { hilo, acabadas, ante }: Turno): boolean {
  const suyo = estado.marcha[hilo - 1];
  const operacion = operacionDe(estado, hilo);
  if (suyo === undefined || operacion === undefined || suyo.acabadas > acabadas) return true;
  if (suyo.acabadas < acabadas || ante === undefined) return suyo.acabadas === acabadas;
  const pasos = pasosDe(estado, operacion);
  return suyo.paso !== null && pasos.indexOf(suyo.paso) >= pasos.indexOf(ante);
}

/**
 * Libera en cuanto puede, sigue los turnos y, cuando se acaban, avanza el primero que tenga algo que hacer. A quien
 * duerme lo despierta el último.
 */
function siguiente(estado: Estado): Accion | null {
  const pueden = alternativas(estado);
  const recogida = pueden.find(({ tipo }) => tipo === 'recoger');
  if (recogida !== undefined) return recogida;
  const turno = estado.turnos.find((uno) => !haLlegado(estado, uno));
  if (turno !== undefined && pueden.length > 0) return { tipo: 'avanzar', hilo: turno.hilo };
  const despierto = pueden.find((accion) => accion.tipo === 'avanzar' && accion.hilo !== estado.dormido);
  return despierto ?? pueden[0] ?? null;
}

// ------------------------------------------------------------------------------------- Comprobaciones

/** Lo que un hilo tiene derecho a encontrar sin liberar. */
function protegidos(estado: Estado, hilo: number): readonly Direccion[] {
  const suyo = estado.marcha[hilo - 1];
  const operacion = operacionDe(estado, hilo);
  if (suyo === undefined || operacion === undefined) return [];
  if (estado.recuperacion === 'peligro') {
    // Lo anotado no vale hasta que se comprueba que seguía en la estructura.
    const pasos = pasosDe(estado, operacion);
    const va = suyo.paso === null ? -1 : pasos.indexOf(suyo.paso);
    const comprobados = (['comprobar', 'comprobar-siguiente'] as const).filter(
      (paso) => pasos.includes(paso) && va > pasos.indexOf(paso),
    );
    return suyo.peligros.slice(0, comprobados.length);
  }
  // Quien mete en la pila o publica no entra: tiene direcciones, pero solo las compara.
  if (conRegion(estado) && suyo.dentro === null) return [];
  return Object.values(suyo.registros).flatMap(({ a }) => (a === null ? [] : [a]));
}

/** Los nodos en uso a los que se llega desde la estructura o que tiene a su cargo un hilo. */
function conDueno({ nodos, cabeza, marcha }: Estado): ReadonlySet<Direccion | null> {
  return new Set([
    ...alcanzables(nodos, cabeza).map(({ direccion }) => direccion),
    ...marcha.flatMap(({ registros: { nuevo, viejo }, paso }) => [
      nuevo?.a ?? null,
      paso === 'retirar' ? (viejo?.a ?? null) : null,
    ]),
  ]);
}

const seLiberaAlMomento = ({ recuperacion }: Estado): boolean => recuperacion === 'inmediata';
/** Para que un puntero viejo parezca bueno, una dirección liberada tiene que volver a aparecer en la cabeza. */
const puedeVolverUnaDireccion = (estado: Estado): boolean =>
  seLiberaAlMomento(estado) && estado.hilos.flat().some(({ tipo }) => tipo === 'meter');

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'lo que han devuelto las operaciones se explica haciéndolas de una en una',
    seCumple: (estado) => estado.rotura !== null || ponerEnFila(estado) !== null,
    exigible: ({ sinMirar }) => sinMirar !== true,
  },
  {
    nombre: 'ningún nodo en uso se queda sin nadie que llegue a él',
    seCumple: (estado) => {
      const suyos = conDueno(estado);
      return estado.nodos.every(({ estado: como, direccion }) => como !== 'en-uso' || suyos.has(direccion));
    },
    exigible: (estado) => estado.sinMirar !== true && !puedeVolverUnaDireccion(estado),
  },
  {
    nombre: 'nadie sigue un puntero a memoria liberada',
    seCumple: ({ rotura }) => rotura === null,
    exigible: (estado) => !seLiberaAlMomento(estado),
  },
  {
    nombre: 'no se libera un nodo que alguien puede estar mirando',
    seCumple: (estado) =>
      estado.marcha.every((_, orden) =>
        protegidos(estado, orden + 1).every((a) => nodoEn(estado.nodos, a)?.estado !== 'libre'),
      ),
    exigible: (estado) => !seLiberaAlMomento(estado) && estado.recuperacion !== 'contador',
  },
  {
    nombre: 'lo que espera para liberarse está retirado, y lo que está en un cajón, libre',
    seCumple: ({ retirados, marcha, nodos }) =>
      retirados.every(({ direccion }) => nodoEn(nodos, direccion)?.estado === 'retirado') &&
      marcha.every(({ cajon }) => cajon.every((direccion) => nodoEn(nodos, direccion)?.estado === 'libre')),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab09/sin-cerrojos',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
