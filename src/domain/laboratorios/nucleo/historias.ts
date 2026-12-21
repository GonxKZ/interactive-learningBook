/**
 * Qué puede ocurrir a partir de un escenario, y qué se contesta a su predicción.
 *
 * Estas reglas valen para todos los laboratorios:
 *
 * - Una historia termina cuando no queda nada por ocurrir. Si al llegar al horizonte todavía queda algo,
 *   está cortada, y así se marca.
 * - Dos historias que en el mismo paso llegan al mismo estado continúan igual, así que se cuentan una vez.
 * - Si el motor define `alternativas`, mandan ellas. Si no, solo hay una historia: la de `siguiente`.
 * - Nada se mira sin límite: ni la búsqueda ni la historia propia pasan de `maximo` estados.
 *
 * La búsqueda no se fía del motor ni de la clave. En cada estado comprueba que `siguiente` lleve a uno de
 * los estados a los que llevan las `alternativas`, y que no proponga nada solo cuando no queda ninguna; y
 * si dos estados comparten clave, que sean iguales. Si algo falla, no contesta y dice por qué.
 */
import { mismoDato } from './datos.ts';
import type { Escenario, Final, Motor } from './motor.ts';

export interface Historia<Estado, Accion> extends Final<Estado> {
  /** Las acciones que llevan hasta aquí desde la partida, por el camino más corto. */
  readonly camino: readonly Accion[];
}

export type Historias<Estado, Accion> = readonly [Historia<Estado, Accion>, ...Historia<Estado, Accion>[]];

export interface Limites<Estado> {
  /** Un texto que comparten dos estados si y solo si son iguales. */
  readonly claveDe: (estado: Estado) => string;
  /**
   * Estados que se miran como mucho: un número entero mayor que cero. Si hay más, no se contesta: los que
   * faltan podrían cambiar la respuesta.
   */
  readonly maximo: number;
}

/** Lo que encuentra una búsqueda: todos los finales, o por qué no ha podido mirarlo todo. */
export type Busqueda<Estado, Accion> =
  | { readonly clase: 'completa'; readonly historias: Historias<Estado, Accion> }
  | {
      readonly clase: 'incompleta';
      /** Se lee detrás del nombre de la escena: «pasa por más de 10000 estados: …». */
      readonly motivo: string;
    };

const incompleta = (motivo: string) => ({ clase: 'incompleta', motivo }) as const;

const esMaximoValido = (maximo: number): boolean => Number.isSafeInteger(maximo) && maximo > 0;

const maximoNoValido = (maximo: number) =>
  incompleta(
    `no se puede mirar con un máximo de ${maximo} estados: tiene que ser un número entero mayor que cero`,
  );

const demasiados = (maximo: number) =>
  incompleta(
    `pasa por más de ${maximo} estados: acorta su horizonte o quita del estado lo que crece en cada paso`,
  );

const repetida = (clave: string) =>
  incompleta(`tiene dos estados distintos con la misma clave, «${clave}»: la búsqueda los tomaría por uno`);

type AccionesDeEstado<Accion> =
  | { readonly ok: true; readonly propuesta: Accion | null; readonly acciones: readonly Accion[] }
  | { readonly ok: false; readonly motivo: string };

function accionesCoherentes<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): AccionesDeEstado<Accion> {
  const propuesta = motor.siguiente(estado);
  const acciones = motor.alternativas?.(estado) ?? (propuesta === null ? [] : [propuesta]);
  if (propuesta === null && acciones.length > 0) {
    return { ok: false, motivo: 'tiene un estado en el que siguiente no propone nada y quedan alternativas' };
  }
  if (propuesta !== null && acciones.length === 0) {
    return {
      ok: false,
      motivo: `tiene un estado en el que siguiente propone «${motor.describir(propuesta, estado)}» y no queda ninguna alternativa`,
    };
  }
  return { ok: true, propuesta, acciones };
}

type Expansion<Estado, Accion> =
  | { readonly ok: true; readonly destinos: readonly { readonly accion: Accion; readonly estado: Estado }[] }
  | { readonly ok: false; readonly motivo: string };

function expandirEstado<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
  propuesta: Accion | null,
  acciones: readonly Accion[],
): Expansion<Estado, Accion> {
  const destinos = acciones.map((accion) => ({ accion, estado: motor.reducir(estado, accion).estado }));
  if (propuesta !== null && motor.alternativas !== undefined) {
    const suyo = motor.reducir(estado, propuesta).estado;
    if (!destinos.some((destino) => mismoDato(destino.estado, suyo))) {
      return {
        ok: false,
        motivo: `tiene un estado en el que siguiente propone «${motor.describir(propuesta, estado)}», que no es ninguna de las alternativas`,
      };
    }
  }
  return { ok: true, destinos };
}

/** El estado en el que el lector toma el control. */
export function partidaDe<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  { configuracion, preparacion = [] }: Escenario<Configuracion, Estado, Accion>,
): Estado {
  return preparacion.reduce<Estado>(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar(configuracion),
  );
}

/**
 * La otra historia de una comparación: la misma escena con la configuración y la preparación de
 * `comparar`. `null` si la escena no compara nada.
 */
export function escenaComparada<Configuracion, Estado, Accion>({
  comparar,
  ...escenario
}: Escenario<Configuracion, Estado, Accion>): Escenario<Configuracion, Estado, Accion> | null {
  if (comparar === undefined) return null;
  const { configuracion, preparacion = escenario.preparacion } = comparar;
  return { ...escenario, configuracion, ...(preparacion === undefined ? {} : { preparacion }) };
}

/**
 * Lo que ocurre si nadie interviene. `null` si haría falta mirar más de `maximo` estados, contando la
 * partida, o si `maximo` no es un número entero mayor que cero.
 */
export function historiaPropia<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  maximo: number,
): Historia<Estado, Accion> | null {
  if (!esMaximoValido(maximo)) return null;
  const camino: Accion[] = [];
  let estado = partidaDe(motor, escenario);
  let accion = motor.siguiente(estado);
  for (let mirados = 1; accion !== null && camino.length < escenario.horizonte; mirados += 1) {
    if (mirados >= maximo) return null;
    ({ estado } = motor.reducir(estado, accion));
    camino.push(accion);
    accion = motor.siguiente(estado);
  }
  return { estado, terminada: accion === null, camino };
}

/** Un estado y cómo se llegó a él; `null` en la partida. */
interface Punto<Estado, Accion> {
  readonly estado: Estado;
  readonly llegada: { readonly desde: Punto<Estado, Accion>; readonly accion: Accion } | null;
}

function contar<Estado, Accion>(final: Punto<Estado, Accion>, terminada: boolean): Historia<Estado, Accion> {
  const camino: Accion[] = [];
  for (let { llegada } = final; llegada !== null; { llegada } = llegada.desde) camino.unshift(llegada.accion);
  return { estado: final.estado, terminada, camino };
}

/**
 * Busca todo lo que puede ocurrir, paso a paso: primero lo que cabe en un paso, después lo que cabe en dos.
 *
 * Se detiene después de cada estado, con los que lleva mirados. Así el navegador puede repartir una
 * búsqueda larga en ratos cortos y seguir atendiendo al lector.
 */
export function* buscarHistorias<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  { claveDe, maximo }: Limites<Estado>,
): Generator<number, Busqueda<Estado, Accion>> {
  if (!esMaximoValido(maximo)) return maximoNoValido(maximo);
  const historias: Historia<Estado, Accion>[] = [];
  const terminados = new Map<string, Estado>();
  const partida = partidaDe(motor, escenario);
  let capa = new Map<string, Punto<Estado, Accion>>([[claveDe(partida), { estado: partida, llegada: null }]]);
  let mirados = 0;

  for (let paso = 0; capa.size > 0; paso += 1) {
    const siguiente = new Map<string, Punto<Estado, Accion>>();
    for (const [clave, punto] of capa) {
      if (mirados >= maximo) return demasiados(maximo);
      mirados += 1;
      const { estado } = punto;
      const lectura = accionesCoherentes(motor, estado);
      if (!lectura.ok) return incompleta(lectura.motivo);
      const { propuesta, acciones } = lectura;
      if (acciones.length === 0) {
        const anterior = terminados.get(clave);
        if (anterior === undefined) {
          terminados.set(clave, estado);
          historias.push(contar(punto, true));
        } else if (!mismoDato(anterior, estado)) return repetida(clave);
      } else if (paso < escenario.horizonte) {
        const expansion = expandirEstado(motor, estado, propuesta, acciones);
        if (!expansion.ok) return incompleta(expansion.motivo);
        for (const destino of expansion.destinos) {
          const suya = claveDe(destino.estado);
          const yaEsta = siguiente.get(suya);
          if (yaEsta === undefined) {
            siguiente.set(suya, {
              estado: destino.estado,
              llegada: { desde: punto, accion: destino.accion },
            });
          } else if (!mismoDato(yaEsta.estado, destino.estado)) return repetida(suya);
        }
      } else historias.push(contar(punto, false));
      yield mirados;
    }
    capa = siguiente;
  }
  const [primera, ...resto] = historias;
  // La partida siempre se mira y siempre acaba en alguna historia: esta rama no se alcanza.
  return primera === undefined ? demasiados(maximo) : { clase: 'completa', historias: [primera, ...resto] };
}

/** Lo que encuentra la búsqueda de un camino hasta una condición: la historia más corta, que no existe o por qué no se pudo terminar. */
export type BusquedaDeCamino<Estado, Accion> =
  | { readonly clase: 'encontrado'; readonly historia: Historia<Estado, Accion> }
  | { readonly clase: 'no-existe' }
  | { readonly clase: 'incompleta'; readonly motivo: string };

/**
 * Busca por anchura la historia más corta que llega a un estado donde se cumple `condicion`, sin
 * repetir estados ya visitados y deteniéndose después de cada estado mirado.
 */
export function* buscarCamino<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  condicion: (estado: Estado) => boolean,
  { claveDe, maximo }: Limites<Estado>,
): Generator<number, BusquedaDeCamino<Estado, Accion>> {
  if (!esMaximoValido(maximo)) return maximoNoValido(maximo);
  const partida = partidaDe(motor, escenario);
  const vistos = new Map<string, Estado>([[claveDe(partida), partida]]);
  let capa: Punto<Estado, Accion>[] = [{ estado: partida, llegada: null }];
  let mirados = 0;

  for (let paso = 0; capa.length > 0; paso += 1) {
    const siguiente: Punto<Estado, Accion>[] = [];
    for (const punto of capa) {
      if (mirados >= maximo) return demasiados(maximo);
      mirados += 1;
      const { estado } = punto;
      const lectura = accionesCoherentes(motor, estado);
      if (!lectura.ok) return incompleta(lectura.motivo);
      const { propuesta, acciones } = lectura;
      if (condicion(estado)) {
        return { clase: 'encontrado', historia: contar(punto, acciones.length === 0) };
      }
      if (acciones.length > 0 && paso < escenario.horizonte) {
        const expansion = expandirEstado(motor, estado, propuesta, acciones);
        if (!expansion.ok) return incompleta(expansion.motivo);
        for (const destino of expansion.destinos) {
          const suya = claveDe(destino.estado);
          const anterior = vistos.get(suya);
          if (anterior === undefined) {
            vistos.set(suya, destino.estado);
            siguiente.push({ estado: destino.estado, llegada: { desde: punto, accion: destino.accion } });
          } else if (!mismoDato(anterior, destino.estado)) return repetida(suya);
        }
      }
      yield mirados;
    }
    capa = siguiente;
  }
  return { clase: 'no-existe' };
}

/** El camino más corto hasta un estado que cumpla `condicion`, de una vez. */
export function caminoMasCorto<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  condicion: (estado: Estado) => boolean,
  limites: Limites<Estado>,
): BusquedaDeCamino<Estado, Accion> {
  return hastaElFinal(buscarCamino(motor, escenario, condicion, limites));
}

/** Todo lo que puede ocurrir, de una vez. */
export function historiasPosibles<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  limites: Limites<Estado>,
): Busqueda<Estado, Accion> {
  return hastaElFinal(buscarHistorias(motor, escenario, limites));
}

/** Corre una búsqueda por tramos hasta que acaba. */
export function hastaElFinal<Resultado>(busqueda: Generator<unknown, Resultado>): Resultado {
  for (;;) {
    const tramo = busqueda.next();
    if (tramo.done === true) return tramo.value;
  }
}

export type Respuesta<Estado, Accion> =
  | {
      readonly clase: 'respondida';
      readonly opcion: number;
      readonly explicacion: string;
      /** Las historias en las que se apoya. Con su camino, el lector puede ver cualquiera paso a paso. */
      readonly historias: Historias<Estado, Accion>;
    }
  | { readonly clase: 'sin-respuesta'; readonly motivo: string };

const sinRespuesta = (motivo: string) => ({ clase: 'sin-respuesta', motivo }) as const;

function evaluarRespuesta<Estado, Accion, Recibidos extends Historias<Estado, Accion>>(
  id: string,
  horizonte: number,
  opciones: readonly [string, string, ...string[]],
  hastaElHorizonte: boolean,
  historias: Recibidos,
  correcta: (finales: Recibidos) => number,
  explicacion: (finales: Recibidos) => string,
): Respuesta<Estado, Accion> {
  const todasTerminan = historias.every(({ terminada }) => terminada);
  if (!todasTerminan && !hastaElHorizonte) {
    return sinRespuesta(
      `«${id}» no termina siempre en ${horizonte} pasos: alarga su horizonte o limita la pregunta con «hastaElHorizonte»`,
    );
  }
  if (todasTerminan && hastaElHorizonte) {
    return sinRespuesta(
      `Todas las historias de «${id}» terminan antes del horizonte: sobra «hastaElHorizonte»`,
    );
  }
  const opcion = correcta(historias);
  return opciones[opcion] === undefined
    ? sinRespuesta(
        `«${id}» contesta con la opción ${opcion} y solo hay ${opciones.length}, contando desde cero`,
      )
    : { clase: 'respondida', opcion, explicacion: explicacion(historias), historias };
}

/**
 * Contesta la predicción de un escenario, o dice por qué no se puede, deteniéndose como `buscarHistorias`
 * para que el navegador la reparta en ratos cortos. `null` si el escenario no pregunta nada.
 */
export function* buscarRespuesta<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  limites: Limites<Estado>,
): Generator<number, Respuesta<Estado, Accion> | null> {
  const { id, horizonte, prediccion } = escenario;
  if (prediccion === undefined) return null;
  const hastaElHorizonte = prediccion.hastaElHorizonte ?? false;

  if (!Number.isSafeInteger(horizonte) || horizonte < 0) {
    return sinRespuesta(`El horizonte de «${id}» tiene que ser un número entero de pasos`);
  }
  if (!esMaximoValido(limites.maximo))
    return sinRespuesta(`«${id}» ${maximoNoValido(limites.maximo).motivo}`);

  switch (prediccion.segun) {
    case 'todas-las-historias': {
      if (motor.alternativas === undefined) {
        return sinRespuesta(`«${id}» pregunta por todas las historias, y su motor solo conoce una`);
      }
      const busqueda = yield* buscarHistorias(motor, escenario, limites);
      if (busqueda.clase === 'incompleta') return sinRespuesta(`«${id}» ${busqueda.motivo}`);
      return evaluarRespuesta(
        id,
        horizonte,
        prediccion.opciones,
        hastaElHorizonte,
        busqueda.historias,
        prediccion.correcta,
        prediccion.explicacion,
      );
    }
    case 'esta-historia': {
      const propia = historiaPropia(motor, escenario, limites.maximo);
      if (propia === null) return sinRespuesta(`«${id}» ${demasiados(limites.maximo).motivo}`);
      const historias: readonly [Historia<Estado, Accion>] = [propia];
      return evaluarRespuesta(
        id,
        horizonte,
        prediccion.opciones,
        hastaElHorizonte,
        historias,
        prediccion.correcta,
        prediccion.explicacion,
      );
    }
    case 'las-dos-historias': {
      const comparada = escenaComparada(escenario);
      if (comparada === null) {
        return sinRespuesta(
          `«${id}» pregunta por las dos historias de una comparación, pero no tiene ninguna`,
        );
      }
      const propia = historiaPropia(motor, escenario, limites.maximo);
      const otra = historiaPropia(motor, comparada, limites.maximo);
      if (propia === null || otra === null) {
        return sinRespuesta(`«${id}» ${demasiados(limites.maximo).motivo}`);
      }
      const historias: readonly [Historia<Estado, Accion>, Historia<Estado, Accion>] = [propia, otra];
      return evaluarRespuesta(
        id,
        horizonte,
        prediccion.opciones,
        hastaElHorizonte,
        historias,
        prediccion.correcta,
        prediccion.explicacion,
      );
    }
  }
}

/**
 * Contesta la predicción de un escenario de una vez, o dice por qué no se puede. La usan el sitio y la
 * construcción, que se detiene si alguna pregunta se queda sin respuesta. `null` si el escenario no
 * pregunta nada.
 */
export function responder<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  limites: Limites<Estado>,
): Respuesta<Estado, Accion> | null {
  return hastaElFinal(buscarRespuesta(motor, escenario, limites));
}
