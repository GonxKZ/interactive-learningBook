/**
 * El arnés de pruebas de las mesas, sin azar: todo lo que se puede comprobar de una mesa leyendo su
 * ficha y recorriendo sus escenas. `_pruebas/arnes.ts` lo completa con historias al azar.
 *
 * Cada defecto dice qué regla del contrato se incumple, dónde ha aparecido y qué pasa, con las palabras
 * que el lector vería. Un mismo defecto se cuenta una vez, en el primer sitio en que aparece, y de cada
 * regla se cuentan tres como mucho.
 */
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { esDatoPlano } from './datos.ts';
import { estropearEstado, vigilarLectura } from './estropear.ts';
import { MAXIMO_DE_ESTADOS } from './limites.ts';
import { historiasDe, pilotoAtascado, prepararEscena, recorrerEscena, seguirAlPiloto } from './recorrido.ts';
import type { HistoriaDelPiloto, HistoriasRevisables, Recorrido } from './recorrido.ts';
import {
  revisarEscenarioQuieto,
  revisarFicha,
  revisarOrdenDeEscenas,
  revisarPrediccion,
} from './revision-de-ficha.ts';
import { crearRevisor, intentar } from './revisor.ts';
import type { Anatomia, Defecto, Exigencias, Revisor } from './revisor.ts';

export type { Alcance, Recorrido } from './recorrido.ts';
export type { Defecto, Regla } from './revisor.ts';

export interface OpcionesDeRevision {
  /** Estados distintos de cada escena que se revisan con todo detalle. Por omisión, 300. */
  readonly estados?: number;
  /**
   * Estados distintos que se miran como mucho al comprobar los invariantes de cada historia.
   * Por omisión, `MAXIMO_DE_ESTADOS` (10 000), o `estados` si es mayor.
   */
  readonly limite?: number;
  /**
   * Si es verdadero, se señala como defecto cualquier historia cuyo espacio alcanzable supere `limite`,
   * para que una mesa pueda exigir que los invariantes se comprueben en todos sus estados.
   */
  readonly espacioCompleto?: boolean;
  /**
   * Identificadores de las obras del catálogo. Si se entrega, el arnés comprueba que todas las citas
   * de la ficha y de las piezas existan en el catálogo.
   */
  readonly recursos?: ReadonlySet<IdRecurso>;
}

/** Cómo sigue una historia en una prueba al azar. Los índices se toman en módulo, así que todos valen. */
export type Decision<Accion> =
  | { readonly tipo: 'piloto' }
  | { readonly tipo: 'alternativa'; readonly indice: number }
  /** Una acción que ya ha aparecido antes en cualquier escena: así se prueba fuera de su momento. */
  | { readonly tipo: 'conocida'; readonly indice: number }
  | { readonly tipo: 'propia'; readonly accion: Accion };

const ESTADOS_EN_DETALLE = 300;
/** Estados del piloto que se estropean para ver si algún invariante lo nota. */
const MUESTRA_DE_ESTADOS = 12;

/** Las acciones con que se preparan todas las escenas: así se prueban también fuera de su momento. */
function recordarPreparaciones<Configuracion, Estado, Accion, Suceso>(
  { escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  for (const { preparacion = [], comparar } of escenarios) {
    for (const accion of [...preparacion, ...(comparar?.preparacion ?? [])]) revisor.recordar(accion);
  }
}

/** Comprueba que ningún invariante ignore el estado y que alguno note un estado estropeado. */
function revisarInvariantesVacios<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  muestra: readonly Estado[],
  { anotar, huboInvarianteRoto }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const primero = muestra[0];
  if (motor.invariantes.length === 0 || primero === undefined) return;
  if (typeof primero === 'object' && primero !== null) {
    for (const { nombre, seCumple } of motor.invariantes) {
      const { valor, leido } = vigilarLectura(primero);
      const intento = intentar(() => seCumple(valor));
      if (intento.ok && intento.valor && !leido()) {
        anotar(
          'invariante',
          'invariantes',
          `El invariante «${nombre}» no mira el estado: siempre dice que se cumple`,
        );
      }
    }
  }
  if (huboInvarianteRoto()) return;
  const loNota = (estropeado: Estado): boolean =>
    motor.invariantes.some(({ seCumple }) => {
      const intento = intentar(() => seCumple(estropeado));
      return intento.ok && !intento.valor;
    });
  for (const [turno, estado] of muestra.entries()) {
    for (const estropeado of estropearEstado(estado, turno)) if (loNota(estropeado)) return;
  }
  anotar(
    'invariante',
    'invariantes',
    'Ningún invariante nota un estado estropeado: revisa que comprueben algo real',
  );
}

/** Lo que se ha comprobado de una mesa: sus defectos y hasta dónde se ha llegado en cada historia. */
export interface Revision {
  readonly defectos: readonly Defecto[];
  readonly recorridos: readonly Recorrido[];
}

const sonIguales = <Estado, Suceso>(
  una: HistoriaDelPiloto<Estado, Suceso>,
  otra: HistoriaDelPiloto<Estado, Suceso>,
): boolean => mismoDato([una.partida, una.pasos], [otra.partida, otra.pasos]);

/** Por qué una historia no se ha recorrido entera, para la mesa que lo exige. */
function loQueFaltaPorMirar({ alcance }: Recorrido, limite: number, horizonte: number): string | null {
  switch (alcance) {
    case 'entero':
      return null;
    case 'hasta-el-horizonte':
      return `Alguna historia sigue después del paso ${horizonte}: alarga el horizonte de la escena para comprobar los invariantes en todos sus estados`;
    case 'hasta-el-limite':
      return `Tiene más de ${limite} estados alcanzables: no se han podido comprobar los invariantes en todos`;
  }
}

/**
 * Todo lo que se puede comprobar de una mesa sin azar: su ficha y sus escenas, cada una siguiendo al
 * piloto automático y recorriendo todos los estados a los que se puede llegar, hasta `limite`.
 */
export function explorarMesa<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  { estados = ESTADOS_EN_DETALLE, limite, espacioCompleto = false, recursos }: OpcionesDeRevision = {},
): Revision {
  const hasta = { enDetalle: estados, limite: limite ?? Math.max(estados, MAXIMO_DE_ESTADOS) };
  const revisor = crearRevisor(mesa, recursos);
  const recorridos: Recorrido[] = [];
  const muestra: Estado[] = [];
  revisarFicha(mesa, revisor);
  revisarOrdenDeEscenas(mesa, revisor);
  for (const escenario of mesa.escenarios) revisarEscenarioQuieto(mesa, escenario, revisor);
  recordarPreparaciones(mesa, revisor);

  for (const escenario of mesa.escenarios) {
    const lugarDeLaEscena = `escena «${escenario.id}»`;
    const exigencias: Exigencias = { noExigidos: new Set(), rotos: new Set() };
    const contadas: HistoriaDelPiloto<Estado, Suceso>[] = [];
    for (const historia of historiasDe(escenario)) {
      const partida = prepararEscena(mesa, historia, revisor, exigencias);
      if (partida === undefined) continue;
      const contada = seguirAlPiloto(historia, revisor, partida, exigencias);
      contadas.push(contada);
      muestra.push(partida.estado, ...contada.pasos.map((paso) => paso.estado));
      const recorrido = recorrerEscena(mesa, historia, revisor, partida.estado, hasta, exigencias);
      recorridos.push(recorrido);
      const falta = loQueFaltaPorMirar(recorrido, hasta.limite, escenario.horizonte);
      if (espacioCompleto && falta !== null) revisor.anotar('invariante', historia.lugar, falta);
    }
    const [una, otra] = contadas;
    if (una !== undefined && otra !== undefined && sonIguales(una, otra)) {
      revisor.anotar(
        'escenario',
        lugarDeLaEscena,
        `Las dos historias de «${escenario.id}» son iguales paso a paso: la configuración de comparar no cambia nada`,
      );
    }
    for (const nombre of exigencias.noExigidos) {
      if (exigencias.rotos.has(nombre)) continue;
      revisor.anotar(
        'invariante',
        lugarDeLaEscena,
        `«${nombre}» deja de exigirse en la escena «${escenario.id}», pero no se rompe en ninguno de sus estados: ` +
          'la escena promete enseñar algo que no ocurre',
      );
    }
    // Con el piloto atascado la pregunta tampoco se contesta, y su aviso mandaría alargar el horizonte.
    if (!contadas.some(({ atascado }) => atascado)) revisarPrediccion(mesa, escenario, revisor);
  }
  revisarInvariantesVacios(mesa, elegirMuestra(muestra), revisor);
  return { defectos: revisor.defectos, recorridos };
}

/** Unos cuantos estados repartidos por todas las historias. */
function elegirMuestra<Estado>(estados: readonly Estado[]): readonly Estado[] {
  const planos = estados.filter((estado) => esDatoPlano(estado));
  const cada = Math.ceil(planos.length / MUESTRA_DE_ESTADOS);
  return planos.filter((_, posicion) => posicion % cada === 0);
}

/** Los defectos de una mesa, sin decir hasta dónde se ha llegado en cada historia. */
export function revisarMesa<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  opciones?: OpcionesDeRevision,
): readonly Defecto[] {
  return explorarMesa(mesa, opciones).defectos;
}

/**
 * Sigue una historia decidida de antemano desde el principio de una escena, revisando cada paso, y se
 * detiene en el horizonte o en el primer paso que tenga algún defecto. Es lo que repiten las pruebas al
 * azar: `escena` y los índices de las decisiones se toman en módulo.
 */
export function revisarRecorrido<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  escena: number,
  decisiones: readonly Decision<Accion>[],
): readonly Defecto[] {
  const [primera, ...resto] = mesa.escenarios;
  const historias: HistoriasRevisables<Configuracion, Estado, Accion> = [
    ...historiasDe(primera),
    ...resto.flatMap((escenario) => historiasDe(escenario)),
  ];
  const historia = historias[escena % historias.length] ?? historias[0];
  const { escenario, lugar } = historia;
  const revisor = crearRevisor(mesa);
  recordarPreparaciones(mesa, revisor);
  const exigencias: Exigencias = { noExigidos: new Set(), rotos: new Set() };
  const partida = prepararEscena(mesa, historia, revisor, exigencias);
  if (partida === undefined || revisor.defectos.length > 0) return revisor.defectos;
  let { estado, anatomia } = partida;
  let pasos = 0;
  for (const decision of decisiones) {
    if (pasos >= escenario.horizonte) break;
    const { siguiente, alternativas } = revisor.posibles(`${lugar}, paso ${pasos}`, estado);
    const accion = elegir(decision, siguiente, alternativas, revisor.conocidas);
    if (revisor.defectos.length > 0) break;
    if (accion === undefined) continue;
    const donde = `${lugar}, paso ${pasos + 1}`;
    let despues: Anatomia | undefined;
    const paso = revisor.revisarPaso(donde, estado, accion, anatomia, (otro) => {
      despues = revisor.revisarEstado(donde, otro, exigencias);
      return despues;
    });
    if (paso === undefined) break;
    if (decision.tipo === 'piloto' && mismoDato(paso.estado, estado)) {
      revisor.anotar('alternativas', donde, pilotoAtascado(paso.descripcion));
    }
    if (revisor.defectos.length > 0) break;
    [estado, anatomia, pasos] = [paso.estado, despues, pasos + 1];
  }
  return revisor.defectos;
}

function elegir<Accion>(
  decision: Decision<Accion>,
  siguiente: Accion | null,
  alternativas: readonly Accion[],
  conocidas: readonly Accion[],
): Accion | undefined {
  switch (decision.tipo) {
    case 'piloto':
      return siguiente ?? undefined;
    case 'alternativa':
      return alternativas[decision.indice % Math.max(alternativas.length, 1)];
    case 'conocida':
      return conocidas[decision.indice % Math.max(conocidas.length, 1)];
    case 'propia':
      return decision.accion;
  }
}
