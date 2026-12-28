/** Las cuentas del dibujo: a qué escala va el tiempo, qué se ve en cada carril y cuándo llega cada ficha a su sitio. */
import {
  alternativas,
  avanzar,
  deTiron,
  iniciar,
  leQueda,
} from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import type {
  Configuracion,
  Estado,
  Suceso,
  Trabajo,
} from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import { trozosDe } from '#dominio/instrumentos/ins-simulador-de-planificacion/piezas.ts';
import type { Trozo } from '#dominio/instrumentos/ins-simulador-de-planificacion/piezas.ts';
import { conComa, enMs } from '#dominio/instrumentos/ins-simulador-de-planificacion/textos.ts';
import { escalaPara, parteDe, VUELO } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Trecho } from '../linea-de-tiempo/tiempo.ts';

/** Con seis trabajos y eligiendo a mano salen unos dos mil momentos. Con más, la cuenta dejaría de ser instantánea. */
const MOMENTOS = 2000;

/** Todos los momentos por los que puede pasar una historia. Si elige quien lee, los de cada orden posible. */
function momentosDe(configuracion: Configuracion, pasos: number): readonly Estado[] {
  const momentos: Estado[] = [];
  const pendientes = [{ estado: iniciar(configuracion), dados: 0 }];
  for (let uno = pendientes.pop(); uno !== undefined && momentos.length < MOMENTOS; uno = pendientes.pop()) {
    const { estado, dados } = uno;
    momentos.push(estado);
    if (dados < pasos)
      for (const accion of alternativas(estado))
        pendientes.push({ estado: avanzar(estado, accion).estado, dados: dados + 1 });
  }
  return momentos;
}

/** La escala de una escena, para que cada trozo se pueda tocar en cualquier momento de sus historias. */
export const escalaDe = (historias: readonly Configuracion[], pasos: number): Escala =>
  escalaPara(
    historias
      .flatMap((una) => momentosDe(una, pasos))
      .map((estado) => ({ trozos: trozosDe(estado), hasta: estado.ahora })),
  );

/** Hasta qué milisegundo hay algo dibujado, contando a los que aún no han llegado o esperan al disco. */
export const hastaDonde = ({ ahora, trabajos }: Estado, ventana: number): number =>
  Math.max(
    ventana,
    ahora,
    ...trabajos.map(({ situacion, vuelve }) =>
      situacion === 'por-llegar' || situacion === 'esperando' ? vuelve : 0,
    ),
  );

/** Cuándo suben todos a la cola de arriba: las veces que ya han subido y, a partir de la próxima, las que faltan. */
export function subidasDe({ reglas, impulsos, proximoImpulso }: Estado, hasta: number): readonly number[] {
  const { politica, impulso } = reglas;
  if (politica !== 'mlfq' || impulso === null) return [];
  const faltan = Math.max(0, Math.floor((hasta - proximoImpulso) / impulso) + 1);
  return [...impulsos, ...Array.from({ length: faltan }, (_, i) => proximoImpulso + i * impulso)];
}

/* — Los trozos y los carriles ————————————————————————————————————————————— */

export interface Piso extends Trecho {
  readonly nivel: number;
}

/** Por qué colas ha pasado un trozo mientras corría, para dibujarlo a la altura de cada una. */
export function pisosDe({ elecciones = [], desde, hasta }: Trozo): readonly Piso[] {
  const cambios = elecciones.filter(
    ({ nivel }, lugar) => lugar === 0 || nivel !== elecciones[lugar - 1]?.nivel,
  );
  return cambios.map(({ nivel, cuando }, lugar) => ({
    nivel,
    desde: Math.max(desde, cuando),
    hasta: cambios[lugar + 1]?.cuando ?? hasta,
  }));
}

/**
 * Dónde se escribe de quién es un trozo: en la cola en la que más ha corrido. En medio del trozo entero, uno que ha ido
 * bajando de cola no tiene nada a esa altura, y la letra quedaría sobre el papel.
 */
export const dondeVaLaLetra = (trozo: Trozo): Piso => {
  const [primero = { nivel: 0, desde: trozo.desde, hasta: trozo.hasta }, ...resto] = pisosDe(trozo);
  const mide = ({ desde, hasta }: Piso): number => hasta - desde;
  return resto.reduce((ancho, uno) => (mide(uno) > mide(ancho) ? uno : ancho), primero);
};

export interface Rato extends Trecho {
  readonly que: 'corre' | 'espera' | 'disco' | 'retiene';
}

/** Qué ha sido de un trabajo desde que llegó: cuándo corría, cuándo esperaba en la cola y cuándo esperaba al disco. */
export function ratosDe(estado: Estado, trabajo: Trabajo): readonly Rato[] {
  const { nombre, llega, disco, situacion, vuelve } = trabajo;
  if (situacion === 'por-llegar') return [];
  const ratos: Rato[] = [];
  const poner = (que: Rato['que'], desde: number, hasta: number): void => {
    if (hasta > desde) ratos.push({ que, desde, hasta });
  };
  let desde = llega;
  let deRafaga = 0;
  /** Cuándo contesta el disco, si se le ha pedido algo. */
  let contesta = llega;
  const esperar = (hasta: number): void => {
    poner('disco', desde, Math.min(contesta, hasta));
    poner('espera', Math.max(desde, contesta), hasta);
  };
  for (const { clase, quien, desde: empieza, hasta: acaba } of estado.tramos) {
    if (quien !== nombre) continue;
    esperar(empieza);
    poner(clase === 'corre' ? 'corre' : 'retiene', empieza, acaba);
    deRafaga = clase === 'corre' ? deRafaga + acaba - empieza : 0;
    desde = acaba;
    contesta = acaba;
    if (disco !== null && deRafaga >= disco.cada && !estado.reglas.retiene) {
      contesta = acaba + disco.tarda;
      deRafaga = 0;
    }
  }
  if (situacion === 'esperando') contesta = vuelve;
  if (situacion !== 'acabado') esperar(estado.ahora);
  return ratos;
}

/** Lo que ha pasado desde que llegó, hasta ahora o hasta que acabó. */
export const lleva = ({ ahora }: Estado, { llega, acabo }: Trabajo): number =>
  Math.max(0, (acabo ?? ahora) - llega);

/* — Las fichas ————————————————————————————————————————————————————————————— */

/** Lo que pone en la ficha de un trabajo que está en la cola: lo que mira la política o, si no mira nada, lo que le queda. */
export function loQuePone({ reglas }: Estado, trabajo: Trabajo): string {
  switch (reglas.politica) {
    case 'fifo':
    case 'turnos':
    case 'a-mano':
    case 'stcf':
      return enMs(leQueda(trabajo));
    case 'sjf':
      return enMs(deTiron(trabajo));
    case 'mlfq':
      return `${String(trabajo.deCupo)}/${String(reglas.cupo)}`;
    case 'pasos':
      return conComa(trabajo.recuento);
    case 'loteria':
      return conComa(trabajo.billetes);
  }
}

/** Dónde se clava la ficha de un trabajo que no está en la cola: cuando llega, cuando vuelve o cuando acabó. */
export const dondeSeClava = ({ situacion, vuelve, acabo }: Trabajo): number =>
  situacion === 'acabado' ? (acabo ?? 0) : vuelve;

/** Desde qué parte del paso se ve la ficha de un trabajo en su sitio nuevo. `null` si no ha salido del suyo. */
export function cuandoAsoma(
  { nombre }: Trabajo,
  sucesos: readonly Suceso[],
  antes: number,
  ahora: number,
): number | null {
  const suyos = sucesos.filter((suceso) => 'quien' in suceso && suceso.quien === nombre);
  if (suyos.some(({ tipo }) => tipo === 'corre')) return 1 - VUELO;
  const llega = suyos.find(({ tipo }) => tipo === 'llega' || tipo === 'vuelve');
  return llega !== undefined && 'cuando' in llega ? parteDe(llega.cuando, antes, ahora) + VUELO : null;
}
