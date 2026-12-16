/**
 * Qué puede ocurrir a partir de un escenario, y qué se contesta a su predicción.
 *
 * Estas reglas valen para todos los laboratorios:
 *
 * - Una historia termina cuando no queda nada por ocurrir. Si al llegar al horizonte todavía queda algo,
 *   está cortada, y así se marca.
 * - Dos historias que en el mismo paso llegan al mismo estado continúan igual, así que se cuentan una vez.
 * - Si el motor define `alternativas`, mandan ellas. Si no, solo hay una historia: la de `siguiente`.
 */
import type { Escenario, Final, Motor } from './motor.ts';

export interface Historia<Estado, Accion> extends Final<Estado> {
  /** Las acciones que llevan hasta aquí desde la partida, por el camino más corto. */
  readonly camino: readonly Accion[];
}

export type Historias<Estado, Accion> = readonly [Historia<Estado, Accion>, ...Historia<Estado, Accion>[]];

export interface Limites<Estado> {
  /** Un texto que comparten dos estados si y solo si son iguales. */
  readonly claveDe: (estado: Estado) => string;
  /** Estados que se miran como mucho. Si hay más, no se contesta: los que faltan podrían cambiar la respuesta. */
  readonly maximo: number;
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

/** Lo que ocurre si nadie interviene. */
export function historiaPropia<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
): Historia<Estado, Accion> {
  const camino: Accion[] = [];
  let estado = partidaDe(motor, escenario);
  let accion = motor.siguiente(estado);
  while (accion !== null && camino.length < escenario.horizonte) {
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
 * Devuelve `null` si hay que mirar más estados de los permitidos.
 *
 * Se detiene después de cada estado, con los que lleva mirados. Así el navegador puede repartir una
 * búsqueda larga en ratos cortos y seguir atendiendo al lector.
 */
export function* buscarHistorias<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  { claveDe, maximo }: Limites<Estado>,
): Generator<number, Historias<Estado, Accion> | null> {
  const historias: Historia<Estado, Accion>[] = [];
  const terminados = new Set<string>();
  const partida = partidaDe(motor, escenario);
  let capa = new Map<string, Punto<Estado, Accion>>([[claveDe(partida), { estado: partida, llegada: null }]]);
  let mirados = 0;

  for (let paso = 0; capa.size > 0; paso += 1) {
    const siguiente = new Map<string, Punto<Estado, Accion>>();
    for (const [clave, punto] of capa) {
      if (mirados === maximo) return null;
      mirados += 1;
      const acciones = motor.alternativas?.(punto.estado) ?? [];
      if (acciones.length === 0) {
        if (!terminados.has(clave)) historias.push(contar(punto, true));
        terminados.add(clave);
      } else if (paso < escenario.horizonte) {
        for (const accion of acciones) {
          const { estado } = motor.reducir(punto.estado, accion);
          const suya = claveDe(estado);
          if (!siguiente.has(suya)) siguiente.set(suya, { estado, llegada: { desde: punto, accion } });
        }
      } else historias.push(contar(punto, false));
      yield mirados;
    }
    capa = siguiente;
  }
  const [primera, ...resto] = historias;
  return primera === undefined ? null : [primera, ...resto];
}

/** Todo lo que puede ocurrir, de una vez. */
export function historiasPosibles<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  limites: Limites<Estado>,
): Historias<Estado, Accion> | null {
  const busqueda = buscarHistorias(motor, escenario, limites);
  let tramo = busqueda.next();
  while (tramo.done !== true) tramo = busqueda.next();
  return tramo.value;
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

/**
 * Contesta la predicción de un escenario, o dice por qué no se puede. La usan el sitio y la construcción,
 * que se detiene si alguna pregunta se queda sin respuesta. `null` si el escenario no pregunta nada.
 */
export function responder<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  limites: Limites<Estado>,
): Respuesta<Estado, Accion> | null {
  const { id, horizonte, prediccion } = escenario;
  if (prediccion === undefined) return null;
  const { opciones, segun, hastaElHorizonte = false, correcta, explicacion } = prediccion;
  const sinRespuesta = (motivo: string) => ({ clase: 'sin-respuesta', motivo }) as const;

  if (segun === 'todas-las-historias' && motor.alternativas === undefined) {
    return sinRespuesta(`«${id}» pregunta por todas las historias, y su motor solo conoce una`);
  }
  const comparada = escenaComparada(escenario);
  if (segun === 'las-dos-historias' && comparada === null) {
    return sinRespuesta(`«${id}» pregunta por las dos historias de una comparación, pero no tiene ninguna`);
  }
  const historias: Historias<Estado, Accion> | null =
    segun === 'todas-las-historias'
      ? historiasPosibles(motor, escenario, limites)
      : [
          historiaPropia(motor, escenario),
          ...(segun === 'las-dos-historias' && comparada !== null ? [historiaPropia(motor, comparada)] : []),
        ];
  if (historias === null) {
    return sinRespuesta(
      `«${id}» pasa por más de ${limites.maximo} estados: acórtalo para poder mirarlos todos`,
    );
  }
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
