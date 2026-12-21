/**
 * Cómo se recorre una historia al revisarla: su preparación, lo que hace el piloto automático y todos los
 * estados a los que se puede llegar desde la partida.
 */
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { congelar, copiar, esDatoPlano } from './datos.ts';
import type { Anatomia, Exigencias, Revisor } from './revisor.ts';
import { intentar } from './revisor.ts';

/** De las acciones ya vistas, cuántas se prueban a deshora en cada estado, por turnos. */
const CONOCIDAS_POR_ESTADO = 3;
/** Estados a los que solo se llega con una acción a deshora que se miran en cada historia. */
const ESTADOS_A_DESHORA = 100;

/** Una historia que se revisa: la de una escena o la otra de su comparación, con el nombre de su sitio. */
export interface HistoriaRevisable<Configuracion, Estado, Accion> {
  readonly escenario: Escenario<Configuracion, Estado, Accion>;
  /** «escena «sb»» o, si compara, «escena «sb», historia «Sin búfer»». */
  readonly lugar: string;
  /** Los fotogramas son pasos de la historia de la escena; la otra se enseña a su lado. */
  readonly conFotogramas: boolean;
}

export type HistoriasRevisables<Configuracion, Estado, Accion> = readonly [
  HistoriaRevisable<Configuracion, Estado, Accion>,
  ...HistoriaRevisable<Configuracion, Estado, Accion>[],
];

export function historiasDe<Configuracion, Estado, Accion>(
  escenario: Escenario<Configuracion, Estado, Accion>,
): HistoriasRevisables<Configuracion, Estado, Accion> {
  const lugar = `escena «${escenario.id}»`;
  const { comparar } = escenario;
  const comparada = escenaComparada(escenario);
  if (comparar === undefined || comparada === null) return [{ escenario, lugar, conFotogramas: true }];
  const [suya, otra] = comparar.rotulos;
  return [
    { escenario, lugar: `${lugar}, historia «${suya}»`, conFotogramas: true },
    { escenario: comparada, lugar: `${lugar}, historia «${otra}»`, conFotogramas: false },
  ];
}

/** Dónde empieza a contar los pasos el lector, con sus piezas si se han podido examinar. */
export interface Partida<Estado> {
  readonly estado: Estado;
  readonly anatomia: Anatomia | undefined;
}

/** Estado tras la preparación, revisando cada paso; `undefined` si no se llega. */
export function prepararEscena<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { escenario, lugar }: HistoriaRevisable<Configuracion, Estado, Accion>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
  exigencias: Exigencias,
): Partida<Estado> | undefined {
  const alIniciar = `${lugar}, al iniciar`;
  const configuracion = congelar(copiar(escenario.configuracion));
  const inicial = revisor.llamar(alIniciar, 'iniciar', () => motor.iniciar(configuracion));
  if (inicial === undefined) return undefined;
  let estado: Estado = congelar(inicial);
  if (esDatoPlano(configuracion) && esDatoPlano(estado)) {
    const suya = copiar(configuracion);
    const otraVez = intentar(() => motor.iniciar(suya));
    if (!mismoDato(suya, configuracion)) {
      revisor.anotar('inmutabilidad', alIniciar, 'iniciar ha cambiado la configuración que recibió');
    } else if (!otraVez.ok || !mismoDato(otraVez.valor, estado)) {
      revisor.anotar(
        'determinismo',
        alIniciar,
        'iniciar da dos respuestas distintas para la misma configuración',
      );
    }
  }
  let anatomia = revisor.revisarEstado(alIniciar, estado, exigencias);
  for (const [posicion, accion] of (escenario.preparacion ?? []).entries()) {
    const donde = `${lugar}, preparación ${posicion + 1}`;
    let despues: Anatomia | undefined;
    const paso = revisor.revisarPaso(donde, estado, accion, anatomia, (nuevo) => {
      despues = revisor.revisarEstado(donde, nuevo, exigencias);
      return despues;
    });
    if (paso === undefined) return undefined;
    if (mismoDato(paso.estado, estado)) {
      revisor.anotar(
        'escenario',
        donde,
        `El paso ${posicion + 1} de la preparación («${paso.descripcion}») no cambia el estado`,
      );
    }
    [estado, anatomia] = [paso.estado, despues];
  }
  return { estado, anatomia };
}

export const pilotoAtascado = (descripcion: string): string =>
  `siguiente propone «${descripcion}», que no cambia nada: el piloto la repetiría hasta el horizonte`;

/** Un paso de la historia que se cuenta sola: lo que ha pasado y cómo ha quedado todo. */
export interface PasoDelPiloto<Estado, Suceso> {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export interface HistoriaDelPiloto<Estado, Suceso> {
  readonly partida: Estado;
  readonly pasos: readonly PasoDelPiloto<Estado, Suceso>[];
  /** El piloto propone algo que no cambia nada, así que no pasaría de ahí. */
  readonly atascado: boolean;
}

/** Sigue al piloto automático hasta el final o el horizonte y comprueba que llega a los fotogramas. */
export function seguirAlPiloto<Configuracion, Estado, Accion, Suceso>(
  { escenario, lugar, conFotogramas }: HistoriaRevisable<Configuracion, Estado, Accion>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
  partida: Partida<Estado>,
  exigencias: Exigencias,
): HistoriaDelPiloto<Estado, Suceso> {
  let { estado, anatomia } = partida;
  const pasos: PasoDelPiloto<Estado, Suceso>[] = [];
  while (pasos.length < escenario.horizonte) {
    const { siguiente: accion } = revisor.posibles(`${lugar}, paso ${pasos.length}`, estado);
    if (accion === null) break;
    const donde = `${lugar}, paso ${pasos.length + 1}`;
    let despues: Anatomia | undefined;
    const paso = revisor.revisarPaso(donde, estado, accion, anatomia, (nuevo) => {
      despues = revisor.revisarEstado(donde, nuevo, exigencias);
      return despues;
    });
    if (paso === undefined) break;
    if (mismoDato(paso.estado, estado)) {
      revisor.anotar('alternativas', donde, pilotoAtascado(paso.descripcion));
      return { partida: partida.estado, pasos, atascado: true };
    }
    pasos.push(paso);
    [estado, anatomia] = [paso.estado, despues];
  }
  for (const fotograma of conFotogramas ? escenario.fotogramas : []) {
    if (fotograma > pasos.length && fotograma <= escenario.horizonte) {
      revisor.anotar(
        'escenario',
        lugar,
        `El fotograma ${fotograma} de «${escenario.id}» no llega: la historia termina en el paso ${pasos.length}`,
      );
    }
  }
  return { partida: partida.estado, pasos, atascado: false };
}

/** Hasta dónde ha llegado el recorrido por los estados de una historia. */
export type Alcance =
  /** Se han mirado todos: no queda ninguno al que se pueda llegar. */
  | 'entero'
  /** Todos los que caben en el horizonte de la escena, y alguna historia seguiría después. */
  | 'hasta-el-horizonte'
  /** Hasta el límite de estados. Quedan otros sin mirar. */
  | 'hasta-el-limite';

export interface Recorrido {
  /** La escena y, si compara dos historias, cuál de las dos. */
  readonly lugar: string;
  /** Estados distintos que se han mirado, contando la partida y sin contar los que salen de acciones a deshora. */
  readonly estados: number;
  readonly alcance: Alcance;
}

/** Un estado, a cuántos pasos está de la partida y por dónde se llegó a él. */
interface Nodo<Estado, Accion> {
  readonly estado: Estado;
  readonly profundidad: number;
  readonly llegada: { readonly desde: Nodo<Estado, Accion>; readonly accion: Accion } | null;
}

/** Unas pocas acciones de la lista, distintas en cada turno, para probarlas todas sin probarlas siempre. */
function porTurnos<Accion>(acciones: readonly Accion[], turno: number): readonly Accion[] {
  if (acciones.length <= CONOCIDAS_POR_ESTADO) return acciones;
  return Array.from(
    { length: CONOCIDAS_POR_ESTADO },
    (_, desplazamiento) => acciones[(turno * CONOCIDAS_POR_ESTADO + desplazamiento) % acciones.length],
  ).filter((accion) => accion !== undefined);
}

/**
 * Recorre los estados de una historia, primero los que están a un paso de la partida, luego los que están
 * a dos, sin repetir ninguno. Dice cuántos ha mirado y si han sido todos.
 *
 * Los primeros `enDetalle` se revisan enteros, y en ellos se prueban además acciones a deshora: las que se
 * han visto en otros momentos y ahora nadie propone. De los demás, hasta `limite`, se miran los
 * invariantes, que los pasos se puedan dar y que cada uno cuente algo. Los estados que solo salen de una
 * acción a deshora se miran después, para que no gasten el límite de los que sí pueden ocurrir.
 */
export function recorrerEscena<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { escenario: { horizonte }, lugar }: HistoriaRevisable<Configuracion, Estado, Accion>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
  partida: Estado,
  { enDetalle, limite }: { readonly enDetalle: number; readonly limite: number },
  exigencias: Exigencias,
): Recorrido {
  type NodoSuyo = Nodo<Estado, Accion>;
  if (!esDatoPlano(partida)) return { lugar, estados: 1, alcance: 'hasta-el-limite' };

  const describir = (accion: Accion, estado: Estado): string => {
    const intento = intentar(() => motor.describir(accion, estado));
    return intento.ok ? intento.valor : revisor.claveFija(accion);
  };
  /** «escena «libre», a 2 pasos del principio (El hilo 1 suma uno → El hilo 2 suma uno)». */
  const sitio = (nodo: NodoSuyo, accion?: Accion) => (): string => {
    const camino = accion === undefined ? [] : [describir(accion, nodo.estado)];
    for (let { llegada } = nodo; llegada !== null; { llegada } = llegada.desde) {
      camino.unshift(describir(llegada.accion, llegada.desde.estado));
    }
    const distancia = `${lugar}, a ${camino.length} ${camino.length === 1 ? 'paso' : 'pasos'} del principio`;
    return camino.length === 0 ? distancia : `${distancia} (${camino.join(' → ')})`;
  };
  const seguir = (desde: NodoSuyo, accion: Accion, estado: Estado): NodoSuyo => ({
    estado,
    profundidad: desde.profundidad + 1,
    llegada: { desde, accion },
  });

  const vistos = new Set([revisor.claveFija(partida)]);
  const cola: NodoSuyo[] = [{ estado: partida, profundidad: 0, llegada: null }];
  const aDeshora = new Map<string, NodoSuyo>();
  let alcance: Alcance = 'entero';

  /** Apunta un estado para mirarlo después, si es nuevo y cabe. */
  const encolar = (nodo: NodoSuyo): void => {
    const clave = revisor.claveFija(nodo.estado);
    if (vistos.has(clave)) return;
    if (vistos.size >= limite) {
      alcance = 'hasta-el-limite';
      return;
    }
    vistos.add(clave);
    cola.push(nodo);
  };

  const encolarADeshora = (nodo: NodoSuyo): void => {
    const clave = revisor.claveFija(nodo.estado);
    if (aDeshora.size < ESTADOS_A_DESHORA && !vistos.has(clave) && !aDeshora.has(clave)) {
      aDeshora.set(clave, nodo);
    }
  };

  /** Todo lo que se puede comprobar de un estado y de lo que sale de él. */
  const mirarEntero = (nodo: NodoSuyo, turno: number, alSeguir: (siguiente: NodoSuyo) => void): boolean => {
    const { estado } = nodo;
    revisor.revisarEstadoNuevo(sitio(nodo), estado, exigencias);
    const { siguiente, alternativas } = revisor.posibles(sitio(nodo), estado);
    if (nodo.profundidad >= horizonte) return alternativas.length > 0;
    const dar = (accion: Accion, alLlegar: (siguiente: NodoSuyo) => void): void => {
      const donde = sitio(nodo, accion);
      const paso = revisor.revisarPaso(donde, estado, accion, undefined, () => undefined);
      if (paso === undefined || !esDatoPlano(paso.estado)) return;
      if (siguiente !== null && mismoDato(accion, siguiente) && mismoDato(paso.estado, estado)) {
        revisor.anotar('alternativas', donde, pilotoAtascado(paso.descripcion));
      }
      alLlegar(seguir(nodo, accion, paso.estado));
    };
    for (const accion of alternativas) dar(accion, alSeguir);
    for (const accion of porTurnos(revisor.conocidas, turno)) dar(accion, encolarADeshora);
    return false;
  };

  /** Los invariantes de un estado y, mientras quepan más, a dónde se llega desde él. */
  const mirarDeprisa = (nodo: NodoSuyo): boolean => {
    revisor.revisarInvariantes(sitio(nodo), nodo.estado, exigencias);
    if (alcance === 'hasta-el-limite') return false;
    const posibles = revisor.posiblesDeprisa(sitio(nodo), nodo.estado);
    if (nodo.profundidad >= horizonte) return posibles.length > 0;
    for (const accion of posibles) {
      const estado = revisor.darPasoDeprisa(sitio(nodo, accion), nodo.estado, accion);
      if (estado !== undefined) encolar(seguir(nodo, accion, estado));
    }
    return false;
  };

  for (let turno = 0; turno < cola.length; turno += 1) {
    const nodo = cola[turno];
    if (nodo === undefined) break;
    const cortado = turno < enDetalle ? mirarEntero(nodo, turno, encolar) : mirarDeprisa(nodo);
    if (cortado && alcance === 'entero') alcance = 'hasta-el-horizonte';
  }
  let turno = 0;
  for (const [clave, nodo] of aDeshora) {
    // Al apuntarlo aún no se sabía si alguna historia pasaba por él sin salirse de lo que puede ocurrir.
    if (!vistos.has(clave)) mirarEntero(nodo, turno, encolarADeshora);
    turno += 1;
  }
  return { lugar, estados: vistos.size, alcance };
}
