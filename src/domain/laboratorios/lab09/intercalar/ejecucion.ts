/**
 * Ejecución paso a paso de un programa: en cada paso un hilo hace su siguiente acceso a memoria. Si es una
 * lectura, se elige de qué escritura lee; si es una escritura, detrás de cuál queda en su variable. Solo se
 * dan los pasos que dejan el grafo coherente y sin ciclos en lo que la regla ordena (`ordenes.ts`).
 *
 * El orden en que se dan los pasos es el orden en que se construye el grafo, y no un reloj: una lectura
 * puede elegir un valor viejo aunque la escritura nueva ya esté en el grafo. Como los sucesos se añaden
 * siguiendo el programa y la relación «lee de», ninguna lectura lee de una escritura que dependa de ella.
 * Es lo que pide RC11, y lo que la norma solo recomienda ([atomics.order] 8).
 */
import {
  buscarEvento,
  cabezas,
  escribe,
  idDeLinea,
  idInicial,
  lee,
  ocurreAntes,
  todosLosEventos,
  unir,
  type Ejecucion,
  type Evento,
  type Hilo,
  type IdEvento,
} from './grafo.ts';
import { aristasDe, cicloMasCorto, esDelLenguaje, hayCiclo, type Arista, type Regla } from './ordenes.ts';
import {
  adquiere,
  esAtomica,
  libera,
  lugarDe,
  ordenDe,
  type Instruccion,
  type Operando,
  type Programa,
} from './programa.ts';

/** Qué hilo avanza y, si toca una variable, con qué escritura: de la que lee, o detrás de la que escribe. */
export interface Paso {
  readonly hilo: number;
  /** `null` en las vallas y en el acceso que descubre una carrera. */
  readonly con: IdEvento | null;
}

/** Una línea que el hilo se salta porque su `if` no se cumple. */
export interface Salto {
  readonly linea: number;
  readonly registro: string;
  readonly vale: number;
  readonly hacia: number;
}

export interface PasoDado {
  readonly paso: Paso;
  readonly ejecucion: Ejecucion;
  readonly evento: Evento;
  /** Líneas que el hilo se salta después. */
  readonly saltos: readonly Salto[];
}

/**
 * Cómo le consta a un hilo lo que ha hecho otro: la primera línea suya que ya contaba con ello, y la
 * liberación con la que esa línea se sincronizó.
 */
export interface Aviso {
  readonly de: IdEvento;
  readonly en: IdEvento;
}

/** Por qué una elección no se puede hacer. */
export type Motivo =
  /** Otro acceso que ya ha visto o hecho algo posterior en la variable ocurre antes que este. */
  | {
      readonly clase: 'tapada';
      readonly por: IdEvento;
      /** `null` si es del mismo hilo. */
      readonly aviso: Aviso | null;
    }
  /** No choca con ese acceso, que ya ha ocurrido para este hilo. */
  | { readonly clase: 'ya-ordenada'; readonly por: IdEvento; readonly aviso: Aviso | null }
  /** Entre la lectura y la escritura de un leer-modificar-escribir no cabe nada. */
  | { readonly clase: 'indivisible'; readonly por: IdEvento }
  /** Con ese valor el bucle da otra vuelta, o el cerrojo sigue echado. */
  | { readonly clase: 'sigue-esperando'; readonly leido: number }
  /** Lo que la regla ordena daría la vuelta. */
  | { readonly clase: 'ciclo'; readonly aristas: readonly Arista[] }
  /** Intercalando, una lectura ve siempre la última escritura, y una escritura es siempre la última. */
  | { readonly clase: 'no-es-la-ultima'; readonly ultima: IdEvento };

export interface Opcion {
  readonly paso: Paso;
  /** Lo que lee o, si solo escribe, lo que escribe. */
  readonly valor: number | null;
  /** `null` si se puede elegir. */
  readonly motivo: Motivo | null;
}

function valorDe(operando: Operando, registros: Readonly<Record<string, number>>): number {
  if (typeof operando === 'number') return operando;
  return (registros[operando.registro] ?? 0) + (operando.mas ?? 0);
}

/** Pasa por encima de las líneas cuyo `if` no se cumple. */
function saltar(
  instrucciones: readonly Instruccion[],
  hilo: Hilo,
): { readonly hilo: Hilo; readonly saltos: readonly Salto[] } {
  const saltos: Salto[] = [];
  let { siguiente } = hilo;
  for (const { si } of instrucciones.slice(siguiente)) {
    if (si === undefined) break;
    const vale = hilo.registros[si.registro] ?? 0;
    if (vale === si.igual) break;
    siguiente += 1;
    saltos.push({ linea: siguiente, registro: si.registro, vale, hacia: si.igual });
  }
  return { hilo: { ...hilo, siguiente }, saltos };
}

export function iniciarEjecucion(programa: Programa): Ejecucion {
  const ceros = programa.hilos.map(() => 0);
  const inicial = (lugar: string, valor: number): Evento => ({
    id: idInicial(lugar),
    hilo: 0,
    linea: 0,
    clase: 'escritura',
    variable: lugar,
    orden: null,
    leido: null,
    escrito: valor,
    fuente: null,
    reloj: ceros,
    liberador: null,
    liberadores: [],
    sincronizaCon: [],
  });
  const lugares = [
    ...programa.variables.map(({ nombre, inicial: valor = 0 }) => ({ nombre, valor })),
    ...(programa.cerrojos ?? []).map((nombre) => ({ nombre, valor: 0 })),
  ];
  return {
    hilos: programa.hilos.map(
      (instrucciones) => saltar(instrucciones, { siguiente: 0, registros: {}, eventos: [] }).hilo,
    ),
    iniciales: lugares.map(({ nombre, valor }) => inicial(nombre, valor)),
    modificaciones: Object.fromEntries(lugares.map(({ nombre }) => [nombre, [idInicial(nombre)]])),
    carrera: null,
  };
}

/** Lo que hace la próxima línea de un hilo. */
interface Acceso {
  readonly clase: Evento['clase'];
  /** Lo que escribe, según lo que haya leído. */
  readonly escribir: (leido: number) => number;
  /** Si con ese valor acaba la línea; un bucle de espera o un cerrojo echado dan otra vuelta. */
  readonly acaba: (leido: number) => boolean;
  readonly registro: string | null;
}

function accesoDe(instruccion: Instruccion, registros: Readonly<Record<string, number>>): Acceso {
  const base = { acaba: () => true, registro: null, escribir: () => 0 };
  switch (instruccion.tipo) {
    case 'guardar': {
      const valor = valorDe(instruccion.valor, registros);
      return { ...base, clase: 'escritura', escribir: () => valor };
    }
    case 'cargar':
      return { ...base, clase: 'lectura', registro: instruccion.registro };
    case 'esperar': {
      const esperado = valorDe(instruccion.valor, registros);
      return { ...base, clase: 'lectura', acaba: (leido) => leido === esperado };
    }
    case 'sumar':
      return {
        ...base,
        clase: 'rmw',
        registro: instruccion.registro ?? null,
        escribir: (leido) => leido + instruccion.operando,
      };
    case 'intercambiar':
      return {
        ...base,
        clase: 'rmw',
        registro: instruccion.registro ?? null,
        escribir: () => instruccion.valor,
      };
    case 'girar':
      return { ...base, clase: 'rmw', acaba: (leido) => leido !== 1, escribir: () => 1 };
    case 'bloquear':
      return { ...base, clase: 'rmw', acaba: (leido) => leido === 0, escribir: () => 1 };
    case 'desbloquear':
      return { ...base, clase: 'escritura' };
    case 'valla':
      return { ...base, clase: 'valla' };
  }
}

/**
 * Los hilos que darían vueltas para siempre si nadie más hace nada: cada uno espera en un bucle o en un
 * cerrojo, y lo último que hay en su variable no lo deja salir. Vacío si alguno puede cambiar algo todavía.
 */
export function atrapados(
  programa: Programa,
  { hilos, modificaciones, ...resto }: Ejecucion,
): readonly { readonly hilo: number; readonly lugar: string }[] {
  const quedan = hilos.flatMap(({ siguiente, registros }, posicion) => {
    const instruccion = programa.hilos[posicion]?.[siguiente];
    if (instruccion === undefined) return [];
    const lugar = lugarDe(instruccion) ?? '';
    const ultima = buscarEvento({ hilos, modificaciones, ...resto }, modificaciones[lugar]?.at(-1) ?? null);
    const sale = accesoDe(instruccion, registros).acaba(ultima?.escrito ?? 0);
    return [{ hilo: posicion + 1, lugar, sale }];
  });
  if (resto.carrera !== null || quedan.some(({ sale }) => sale)) return [];
  return quedan.map(({ hilo, lugar }) => ({ hilo, lugar }));
}

function ultimaVallaDeLiberacion(hilo: Hilo): IdEvento | null {
  return hilo.eventos.findLast(({ clase, orden }) => clase === 'valla' && libera(orden))?.id ?? null;
}

/** Lo que cambia en un suceso al sincronizarse: su reloj y las flechas que hay que dibujar. */
function sincronizar(
  ejecucion: Ejecucion,
  { reloj, hilo }: Evento,
  ids: readonly IdEvento[],
): Pick<Evento, 'reloj' | 'sincronizaCon'> {
  const liberaciones = ids.flatMap((id) => buscarEvento(ejecucion, id) ?? []);
  const ajenas = liberaciones.filter((una) => una.hilo !== hilo);
  return {
    reloj: liberaciones.reduce((suyo, una) => unir(suyo, una.reloj), reloj),
    sincronizaCon: ajenas.filter((una) => !ajenas.some((otra) => ocurreAntes(una, otra))).map(({ id }) => id),
  };
}

/** Liberaciones que llegan a quien lea de `escritura`, contando su secuencia de liberación. */
function liberadoresDe(ejecucion: Ejecucion, escritura: Evento): readonly IdEvento[] {
  const ids = cabezas(ejecucion, escritura).flatMap(({ liberador }) =>
    liberador === null ? [] : [liberador],
  );
  return [...new Set(ids)];
}

/** El hilo que avanza, con todo lo que hace falta para probar sus elecciones. */
interface Turno {
  readonly programa: Programa;
  readonly regla: Regla;
  readonly ejecucion: Ejecucion;
  readonly hilo: Hilo;
  readonly acceso: Acceso;
  /** El suceso sin lo que depende de la elección. */
  readonly plantilla: Evento;
  /** Liberación que lleva lo que escriba. */
  readonly liberador: IdEvento | null;
}

function turnoDe(programa: Programa, regla: Regla, ejecucion: Ejecucion, numero: number): Turno | null {
  const hilo = ejecucion.hilos[numero - 1];
  const instruccion = programa.hilos[numero - 1]?.[hilo?.siguiente ?? -1];
  if (ejecucion.carrera !== null || hilo === undefined || instruccion === undefined) return null;
  const linea = hilo.siguiente + 1;
  const id = idDeLinea(numero, linea);
  const orden = ordenDe(programa, instruccion);
  const acceso = accesoDe(instruccion, hilo.registros);
  const anterior = hilo.eventos.at(-1)?.reloj ?? ejecucion.hilos.map(() => 0);
  return {
    programa,
    regla,
    ejecucion,
    hilo,
    acceso,
    plantilla: {
      id,
      hilo: numero,
      linea,
      clase: acceso.clase,
      variable: lugarDe(instruccion),
      orden,
      leido: null,
      escrito: null,
      fuente: null,
      reloj: anterior.map((valor, posicion) => (posicion === numero - 1 ? linea : valor)),
      liberador: null,
      liberadores: [],
      sincronizaCon: [],
    },
    // Solo el lenguaje habla de liberaciones: en una máquina el orden sale de sus propias reglas.
    liberador: !esDelLenguaje(regla) ? null : libera(orden) ? id : ultimaVallaDeLiberacion(hilo),
  };
}

/** El paso hecho: el suceso entra en su hilo y, si escribe, detrás de `tras` en su variable. */
function hacer({ programa, ejecucion, hilo, acceso }: Turno, evento: Evento, con: IdEvento | null): PasoDado {
  const registros =
    acceso.registro === null || evento.leido === null
      ? hilo.registros
      : { ...hilo.registros, [acceso.registro]: evento.leido };
  const avanzado = saltar(programa.hilos[evento.hilo - 1] ?? [], {
    siguiente: evento.linea,
    registros,
    eventos: [...hilo.eventos, evento],
  });
  const hilos = ejecucion.hilos.map((otro, posicion) =>
    posicion === evento.hilo - 1 ? avanzado.hilo : otro,
  );
  const { variable } = evento;
  const anteriores = variable === null ? [] : (ejecucion.modificaciones[variable] ?? []);
  const donde = con === null ? 0 : anteriores.indexOf(con) + 1;
  const modificaciones =
    variable === null || !escribe(evento)
      ? ejecucion.modificaciones
      : {
          ...ejecucion.modificaciones,
          [variable]: [...anteriores.slice(0, donde), evento.id, ...anteriores.slice(donde)],
        };
  return {
    paso: { hilo: evento.hilo, con },
    ejecucion: { ...ejecucion, hilos, modificaciones },
    evento,
    saltos: avanzado.saltos,
  };
}

/**
 * El primer suceso que tapa a este: ocurre antes que él y ya ha escrito, o leído, algo posterior en la
 * variable. Son las cuatro reglas de coherencia de [intro.races] 15 a 18, juntas.
 */
function loQueTapa(ejecucion: Ejecucion, evento: Evento): Evento | undefined {
  const modificaciones = ejecucion.modificaciones[evento.variable ?? ''] ?? [];
  const suya = escribe(evento) ? evento.id : (evento.fuente ?? '');
  const posteriores = modificaciones.slice(modificaciones.indexOf(suya) + 1);
  return todosLosEventos(ejecucion).find(
    (otro) =>
      (posteriores.includes(otro.id) || (otro.fuente !== null && posteriores.includes(otro.fuente))) &&
      ocurreAntes(otro, evento),
  );
}

/** La sincronización por la que `suceso` ya ha ocurrido para un hilo; `null` si es del propio hilo. */
export function avisoDe(ejecucion: Ejecucion, suceso: Evento, hilo: number): Aviso | null {
  if (suceso.hilo === hilo) return null;
  const yaCuenta = (otro: Evento): boolean => otro.id === suceso.id || ocurreAntes(suceso, otro);
  const en = ejecucion.hilos[hilo - 1]?.eventos.find(yaCuenta);
  const de = en?.sincronizaCon.flatMap((id) => buscarEvento(ejecucion, id) ?? []).find(yaCuenta);
  return en === undefined || de === undefined ? null : { de: de.id, en: en.id };
}

const permitido = (regla: Regla, programa: Programa, ejecucion: Ejecucion): boolean =>
  !hayCiclo(aristasDe(regla, programa, ejecucion));

/** El primer acceso de otro hilo que choca con este sin ocurrir antes que él. */
function rival({ ejecucion, plantilla }: Turno): Evento | undefined {
  return ejecucion.hilos
    .flatMap(({ eventos }) => eventos)
    .find(
      (otro) =>
        otro.variable === plantilla.variable &&
        (escribe(otro) || escribe(plantilla)) &&
        !ocurreAntes(otro, plantilla),
    );
}

/** Una valla: no toca ninguna variable, pero puede sincronizarse por lo que su hilo ya ha leído. */
function ponerValla(turno: Turno): PasoDado {
  const { ejecucion, hilo, plantilla } = turno;
  const liberadores = adquiere(plantilla.orden)
    ? [...new Set(hilo.eventos.flatMap((evento) => evento.liberadores))]
    : [];
  const evento = { ...plantilla, ...sincronizar(ejecucion, plantilla, liberadores), liberadores };
  return hacer(turno, evento, null);
}

/** El acceso con una elección concreta, sin mirar todavía si está permitido. */
function acceder(turno: Turno, escritura: Evento): PasoDado {
  const { regla, ejecucion, acceso, plantilla, liberador } = turno;
  if (!lee(plantilla)) {
    const evento = { ...plantilla, escrito: acceso.escribir(0), liberador };
    return hacer(turno, evento, escritura.id);
  }
  const leido = escritura.escrito ?? 0;
  const liberadores = esDelLenguaje(regla) ? liberadoresDe(ejecucion, escritura) : [];
  const evento: Evento = {
    ...plantilla,
    leido,
    fuente: escritura.id,
    ...sincronizar(ejecucion, plantilla, adquiere(plantilla.orden) ? liberadores : []),
    liberadores,
    ...(escribe(plantilla) ? { escrito: acceso.escribir(leido), liberador } : {}),
  };
  return hacer(turno, evento, escritura.id);
}

/** Por qué no se puede elegir `escritura`; `null` si se puede. */
function motivoDe(turno: Turno, escritura: Evento, dado: PasoDado): Motivo | null {
  const { programa, regla, ejecucion, acceso, plantilla } = turno;
  const modificaciones = ejecucion.modificaciones[plantilla.variable ?? ''] ?? [];
  const ultima = modificaciones.at(-1) ?? escritura.id;
  if (regla === 'sc' && escritura.id !== ultima) return { clase: 'no-es-la-ultima', ultima };
  const leido = escritura.escrito ?? 0;
  if (lee(plantilla) && !acceso.acaba(leido)) return { clase: 'sigue-esperando', leido };
  const detras = buscarEvento(ejecucion, modificaciones[modificaciones.indexOf(escritura.id) + 1] ?? null);
  if (escribe(plantilla) && detras?.clase === 'rmw') return { clase: 'indivisible', por: detras.id };
  const tapa = loQueTapa(dado.ejecucion, dado.evento);
  if (tapa !== undefined) return { clase: 'tapada', por: tapa.id, aviso: null };
  if (permitido(regla, programa, dado.ejecucion)) return null;
  return { clase: 'ciclo', aristas: [] };
}

/** Escrituras de la variable que toca la línea, de la más reciente a la más antigua. */
const escriturasDe = ({ ejecucion, plantilla }: Turno): readonly Evento[] =>
  (ejecucion.modificaciones[plantilla.variable ?? ''] ?? [])
    .flatMap((id) => buscarEvento(ejecucion, id) ?? [])
    .reverse();

/** En C++, un acceso normal que choca con otro sin orden entre los dos; `null` si no hay carrera. */
function descubrirCarrera(turno: Turno): PasoDado | null {
  const { programa, regla, ejecucion, hilo, plantilla } = turno;
  if (!esDelLenguaje(regla) || plantilla.variable === null || esAtomica(programa, plantilla.variable))
    return null;
  const choque = rival(turno);
  if (choque === undefined) return null;
  const carrera = { primera: choque.id, segunda: plantilla.id, variable: plantilla.variable };
  const hilos = ejecucion.hilos.map((otro, posicion) =>
    posicion === plantilla.hilo - 1
      ? { ...hilo, siguiente: plantilla.linea, eventos: [...hilo.eventos, plantilla] }
      : otro,
  );
  return {
    paso: { hilo: plantilla.hilo, con: null },
    ejecucion: { ...ejecucion, hilos, carrera },
    evento: plantilla,
    saltos: [],
  };
}

/** Los pasos que un hilo puede dar ahora. Vacío si ha terminado, si espera o si el programa tiene una carrera. */
function pasosDelHilo(
  programa: Programa,
  regla: Regla,
  ejecucion: Ejecucion,
  numero: number,
): readonly PasoDado[] {
  const turno = turnoDe(programa, regla, ejecucion, numero);
  if (turno === null) return [];
  if (turno.plantilla.clase === 'valla') {
    const dado = ponerValla(turno);
    return permitido(regla, programa, dado.ejecucion) ? [dado] : [];
  }
  const carrera = descubrirCarrera(turno);
  if (carrera !== null) return [carrera];
  return escriturasDe(turno).flatMap((escritura) => {
    const dado = acceder(turno, escritura);
    return motivoDe(turno, escritura, dado) === null ? [dado] : [];
  });
}

/**
 * Todo lo que podría elegir un hilo ahora, también lo que no se le permite, con su motivo. La interfaz lo
 * enseña al lado de la línea: cada escritura de la que podría leer, y por qué no de las demás.
 */
export function opcionesDe(
  programa: Programa,
  regla: Regla,
  ejecucion: Ejecucion,
  numero: number,
): readonly Opcion[] {
  const turno = turnoDe(programa, regla, ejecucion, numero);
  if (turno === null) return [];
  const unica = turno.plantilla.clase === 'valla' ? ponerValla(turno) : descubrirCarrera(turno);
  if (unica !== null) return [{ paso: unica.paso, valor: null, motivo: null }];
  return escriturasDe(turno).map((escritura) => {
    const dado = acceder(turno, escritura);
    const motivo = motivoDe(turno, escritura, dado);
    return {
      paso: dado.paso,
      valor: dado.evento.leido ?? dado.evento.escrito,
      motivo: motivo === null ? null : conDetalle(programa, regla, dado, motivo),
    };
  });
}

/** El motivo con lo que hace falta para contarlo, que cuesta y al recorrer todas las historias no se usa. */
function conDetalle(
  programa: Programa,
  regla: Regla,
  { ejecucion, evento }: PasoDado,
  motivo: Motivo,
): Motivo {
  if (motivo.clase === 'ciclo') {
    return { ...motivo, aristas: cicloMasCorto(aristasDe(regla, programa, ejecucion)) ?? [] };
  }
  const tapa = motivo.clase === 'tapada' ? buscarEvento(ejecucion, motivo.por) : undefined;
  if (motivo.clase !== 'tapada' || tapa === undefined) return motivo;
  return { ...motivo, aviso: avisoDe(ejecucion, tapa, evento.hilo) };
}

/** Todo lo que puede pasar ahora: cada hilo que puede avanzar, con cada elección posible. */
export function pasosPosibles(programa: Programa, regla: Regla, ejecucion: Ejecucion): readonly PasoDado[] {
  return ejecucion.hilos.flatMap((_, posicion) => pasosDelHilo(programa, regla, ejecucion, posicion + 1));
}

/** El paso dado, o `null` si ahora no se puede dar. */
export function darPaso(programa: Programa, regla: Regla, ejecucion: Ejecucion, paso: Paso): PasoDado | null {
  return (
    pasosDelHilo(programa, regla, ejecucion, paso.hilo).find((dado) => dado.paso.con === paso.con) ?? null
  );
}

export function haTerminado(programa: Programa, ejecucion: Ejecucion, numero: number): boolean {
  return (ejecucion.hilos[numero - 1]?.siguiente ?? 0) >= (programa.hilos[numero - 1]?.length ?? 0);
}

export const CARRERA = 'carrera de datos';
export const ESPERA = 'se quedan esperando';
export const SIN_OBSERVAR = 'terminan';

/** Lo que se ve al final: los registros y variables que el programa observa. */
export function observado(programa: Programa, ejecucion: Ejecucion): string {
  const registros = ejecucion.hilos.flatMap((hilo) => Object.entries(hilo.registros));
  const finalDe = (nombre: string): number | null => {
    const ultima = ejecucion.modificaciones[nombre]?.at(-1);
    if (ultima !== undefined) return buscarEvento(ejecucion, ultima)?.escrito ?? null;
    return registros.find(([registro]) => registro === nombre)?.[1] ?? null;
  };
  const nombres = programa.observar ?? registros.map(([registro]) => registro);
  const partes = nombres.flatMap((nombre) => {
    const valor = finalDe(nombre);
    return valor === null ? [] : [`${nombre} = ${valor}`];
  });
  return partes.length === 0 ? SIN_OBSERVAR : partes.join(', ');
}

/** Cómo ha acabado una ejecución que ya no puede seguir. */
export function desenlace(programa: Programa, ejecucion: Ejecucion): string {
  if (ejecucion.carrera !== null) return CARRERA;
  const esperan = ejecucion.hilos.some((_, posicion) => !haTerminado(programa, ejecucion, posicion + 1));
  return esperan ? ESPERA : observado(programa, ejecucion);
}

/**
 * Hilos que se esperan en círculo, cada uno por el cerrojo que tiene el siguiente. Vacío si no hay ninguno:
 * también se puede esperar para siempre a quien se fue sin soltarlo.
 */
export function circuloDeEsperas(programa: Programa, ejecucion: Ejecucion): readonly number[] {
  const aQuienEspera = (hilo: number): number | undefined => {
    const instruccion = programa.hilos[hilo - 1]?.[ejecucion.hilos[hilo - 1]?.siguiente ?? 0];
    if (instruccion?.tipo !== 'bloquear' && instruccion?.tipo !== 'girar') return undefined;
    const ultima = ejecucion.modificaciones[lugarDe(instruccion) ?? '']?.at(-1);
    return buscarEvento(ejecucion, ultima ?? null)?.hilo;
  };
  for (const [posicion] of ejecucion.hilos.entries()) {
    const camino = [posicion + 1];
    let otro = aQuienEspera(posicion + 1);
    while (otro !== undefined && !camino.includes(otro)) {
      camino.push(otro);
      otro = aQuienEspera(otro);
    }
    if (otro === posicion + 1 && camino.length > 1) return camino;
  }
  return [];
}
