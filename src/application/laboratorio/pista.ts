/**
 * Una historia del laboratorio: la partida y los pasos que vienen detrás, calculados de antemano.
 *
 * La simulación se adelanta sola hasta el horizonte, y la línea de tiempo enseña la historia entera desde el
 * principio: arrastrarla es elegir qué estado se mira, sin volver a calcular nada. Cuando el lector hace
 * algo en mitad de la historia, lo que venía detrás se sustituye por lo que ocurre a partir de ahí.
 *
 * Se guardan todos los estados. Los motores comparten entre un paso y otro lo que no cambia (ADR 0006), así
 * que cada paso ocupa solo lo suyo y no hacen falta puntos de control.
 */
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import { partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Motor } from '#dominio/laboratorios/nucleo/motor.ts';

export interface PasoDado<Estado, Accion, Suceso> {
  readonly accion: Accion;
  readonly sucesos: readonly Suceso[];
  /** Cómo queda todo después del paso. */
  readonly estado: Estado;
  /** Lo decidió el lector. Los demás los da la simulación sola. */
  readonly propio: boolean;
}

export interface Pista<Configuracion, Estado, Accion, Suceso> {
  readonly configuracion: Configuracion;
  readonly partida: Estado;
  readonly pasos: readonly PasoDado<Estado, Accion, Suceso>[];
  /**
   * `terminada`: no queda nada por ocurrir. `cortada`: quedaba algo, y no cabe en el horizonte.
   * `calculando`: aún no se sabe cómo sigue.
   */
  readonly cierre: 'terminada' | 'cortada' | 'calculando';
}

export function empezar<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  configuracion: Configuracion,
): Pista<Configuracion, Estado, Accion, Suceso> {
  return {
    configuracion,
    partida: partidaDe(motor, { ...escenario, configuracion }),
    pasos: [],
    cierre: 'calculando',
  };
}

/** El estado de un paso. El 0 es la partida; pasado el último, el último. */
export function estadoEn<Configuracion, Estado, Accion, Suceso>(
  { partida, pasos }: Pista<Configuracion, Estado, Accion, Suceso>,
  paso: number,
): Estado {
  return paso <= 0 ? partida : (pasos[Math.min(paso, pasos.length) - 1]?.estado ?? partida);
}

/** Deja que la simulación siga sola `cuantos` pasos más, sin pasar del horizonte. */
export function alargar<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
  horizonte: number,
  cuantos: number,
): Pista<Configuracion, Estado, Accion, Suceso> {
  if (pista.cierre !== 'calculando') return pista;
  const pasos = [...pista.pasos];
  let estado = estadoEn(pista, pasos.length);
  for (let dados = 0; ; dados += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return { ...pista, pasos, cierre: 'terminada' };
    if (pasos.length >= horizonte) return { ...pista, pasos, cierre: 'cortada' };
    if (dados >= cuantos) return { ...pista, pasos };
    const transicion = motor.reducir(estado, accion);
    ({ estado } = transicion);
    pasos.push({ accion, sucesos: transicion.sucesos, estado, propio: false });
  }
}

export interface Intervencion<Configuracion, Estado, Accion, Suceso> {
  readonly pista: Pista<Configuracion, Estado, Accion, Suceso>;
  /** Lo que ha pasado al intentarlo. Si no procede, por qué. */
  readonly sucesos: readonly Suceso[];
  readonly procede: boolean;
}

/** El lector hace algo cuando la historia va por `paso`. */
export function actuarEn<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
  paso: number,
  accion: Accion,
): Intervencion<Configuracion, Estado, Accion, Suceso> {
  const antes = estadoEn(pista, paso);
  const { estado, sucesos } = motor.reducir(antes, accion);
  if (mismoDato(antes, estado)) return { pista, sucesos, procede: false };
  // Hacer lo mismo que iba a ocurrir no cambia el futuro.
  if (mismoDato(pista.pasos[paso]?.accion, accion)) return { pista, sucesos, procede: true };
  const pasos = [...pista.pasos.slice(0, paso), { accion, sucesos, estado, propio: true }];
  return { pista: { ...pista, pasos, cierre: 'calculando' }, sucesos, procede: true };
}

/**
 * Por qué paso va cada historia en cada marca de la línea de tiempo.
 *
 * Una sola historia avanza de paso en paso. Dos avanzan juntas si el motor no tiene reloj; si lo tiene, en
 * cada marca se ve cómo está cada una en ese mismo momento, y las que tienen algo que hacer a la vez lo
 * hacen a la vez. La que acaba antes espera en su final.
 *
 * Si una todavía se está calculando, las marcas llegan hasta donde se sabe seguro. Así, al calcular más,
 * aparecen marcas nuevas al final y ninguna de las que ya había cambia de sitio.
 */
export function alinear<Configuracion, Estado, Accion, Suceso>(
  { reloj }: Motor<Configuracion, Estado, Accion, Suceso>,
  pistas: readonly Pista<Configuracion, Estado, Accion, Suceso>[],
): readonly (readonly number[])[] {
  const sola = pistas.length === 1;
  const momentoDe = (pista: (typeof pistas)[number], paso: number): number => {
    const dado = pista.pasos[paso - 1];
    if (dado === undefined) return Infinity;
    return reloj === undefined || sola ? paso : reloj.momento(dado.estado);
  };
  let marca: readonly number[] = pistas.map(() => 0);
  const marcas = [marca];
  for (;;) {
    const lugares = marca;
    if (pistas.some(({ cierre, pasos }, cual) => cierre === 'calculando' && lugares[cual] === pasos.length)) {
      return marcas;
    }
    const momentos = pistas.map((pista, cual) => momentoDe(pista, (lugares[cual] ?? 0) + 1));
    const ahora = Math.min(...momentos);
    // También se detiene si el reloj da algo que no es un número.
    if (!(ahora < Infinity)) return marcas;
    marca = lugares.map((lugar, cual) => (momentos[cual] === ahora ? lugar + 1 : lugar));
    marcas.push(marca);
  }
}
