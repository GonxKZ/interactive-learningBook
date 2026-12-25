/**
 * El líder de cinco se apaga y las otras cuatro eligen otro, como en Raft. Es el programa del capítulo,
 * `ejemplos/raft/servidor/elecciones.py`, contado mandato a mandato.
 *
 * Cada seguidora espera un plazo que saca al azar. Si se le acaba sin oír a nadie, sube el mandato, se vota y pide el voto a
 * las demás. Cada una vota una vez por mandato, a la primera que se lo pida, y al votar pone otro plazo.
 *
 * Fuente: Ongaro y Ousterhout (2014), *In Search of an Understandable Consensus Algorithm*, §5.2 y §9.3.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

/** La S1 era el líder, y ya no está. */
export const MAQUINAS = ['s2', 's3', 's4', 's5'] as const;
export type Maquina = (typeof MAQUINAS)[number];
/** Más de la mitad de cinco. La que se ha apagado también cuenta. */
export const MAYORIA = 3;

/** El plazo más corto que puede salir, en milisegundos. */
export const PLAZO = 150;
/** Lo que se le puede sumar, como mucho. Son las filas de la tabla del capítulo, menos la de 1, que sale igual que la de 0. */
export const MARGENES = [0, 5, 25, 50, 150] as const;
export type Margen = (typeof MARGENES)[number];
/** Lo que tarda un mensaje. */
export const VIAJE = { desde: 5, hasta: 10 } as const;
/** Al llegar aquí se deja, como en el programa. */
export const TOPE = 10_000;

/** Cuándo puso el plazo y cuándo se le acaba. */
export interface Espera {
  readonly puesto: number;
  readonly vence: number;
}

export interface Servidor {
  readonly mandato: number;
  readonly voto: Maquina | null;
  readonly candidata: boolean;
  readonly espera: Espera;
}

export interface Peticion {
  readonly de: Maquina;
  readonly a: Maquina;
  readonly sale: number;
  readonly llega: number;
  readonly vota: boolean;
  readonly vuelve: number;
}

export interface Candidatura {
  readonly quien: Maquina;
  readonly cuando: number;
  /** Los que ha recibido, con el suyo. */
  readonly votos: number;
}

/** Todo lo que pasa con un mismo número de mandato. */
export interface Mandato {
  readonly numero: number;
  /** El plazo que tenía puesto cada una cuando se presentó la primera. */
  readonly plazos: Readonly<Record<Maquina, Espera>>;
  readonly candidatas: readonly Candidatura[];
  readonly peticiones: readonly Peticion[];
  readonly gana: { readonly quien: Maquina; readonly cuando: number } | null;
}

type Pendiente = { readonly cuando: number } & (
  | { readonly que: 'vence'; readonly quien: Maquina }
  | {
      readonly que: 'pide';
      readonly de: Maquina;
      readonly a: Maquina;
      readonly mandato: number;
      readonly sale: number;
    }
  | {
      readonly que: 'contesta';
      readonly de: Maquina;
      readonly a: Maquina;
      readonly mandato: number;
      /** El mandato de quien contesta. */
      readonly suyo: number;
      readonly vota: boolean;
    }
);

export interface Eleccion {
  readonly margen: Margen;
  readonly azar: Azar;
  /** Milisegundos desde el último latido del líder. */
  readonly ahora: number;
  /** Cuándo se apagó el líder. */
  readonly seApaga: number;
  readonly servidores: Readonly<Record<Maquina, Servidor>>;
  readonly pendientes: readonly Pendiente[];
  readonly mandatos: readonly Mandato[];
}

/* — El azar, una tirada detrás de otra ————————————————————————————————————————— */

const entre = (azar: Azar, desde: number, hasta: number): { readonly valor: number; readonly azar: Azar } => {
  const tirada = tirarReal(azar);
  return { valor: desde + tirada.valor * (hasta - desde), azar: tirada.azar };
};

/** Pone otro plazo a una máquina. El que tuviera deja de contar. */
function ponerPlazo(eleccion: Eleccion, quien: Maquina, cuando: number): Eleccion {
  const { valor: plazo, azar } = entre(eleccion.azar, PLAZO, PLAZO + eleccion.margen);
  const espera: Espera = { puesto: cuando, vence: cuando + plazo };
  return {
    ...eleccion,
    azar,
    servidores: { ...eleccion.servidores, [quien]: { ...eleccion.servidores[quien], espera } },
    pendientes: [
      ...eleccion.pendientes.filter((uno) => uno.que !== 'vence' || uno.quien !== quien),
      { que: 'vence', quien, cuando: espera.vence },
    ],
  };
}

export function empezar(margen: Margen, semilla: number): Eleccion {
  const apagado = entre(crearAzar(semilla), 0, PLAZO / 2);
  const nuevo: Servidor = {
    mandato: 1,
    voto: null,
    candidata: false,
    espera: { puesto: 0, vence: 0 },
  };
  const vacia: Eleccion = {
    margen,
    azar: apagado.azar,
    ahora: 0,
    seApaga: apagado.valor,
    servidores: { s2: nuevo, s3: nuevo, s4: nuevo, s5: nuevo },
    pendientes: [],
    mandatos: [],
  };
  // El último latido no les llega a todas a la vez.
  return MAQUINAS.reduce((eleccion, quien) => {
    const viaje = entre(eleccion.azar, VIAJE.desde, VIAJE.hasta);
    return ponerPlazo({ ...eleccion, azar: viaje.azar }, quien, viaje.valor);
  }, vacia);
}

/* — Lo que pasa —————————————————————————————————————————————————————————————— */

const enElMandato = (
  eleccion: Eleccion,
  numero: number,
  cambiar: (mandato: Mandato) => Mandato,
): Eleccion => ({
  ...eleccion,
  mandatos: eleccion.mandatos.map((uno) => (uno.numero === numero ? cambiar(uno) : uno)),
});

const conServidor = (eleccion: Eleccion, quien: Maquina, cambios: Partial<Servidor>): Eleccion => ({
  ...eleccion,
  servidores: { ...eleccion.servidores, [quien]: { ...eleccion.servidores[quien], ...cambios } },
});

/** Quien ve un mandato mayor que el suyo pasa a ese, sin haber votado a nadie. */
const seEntera = (eleccion: Eleccion, quien: Maquina, mandato: number): Eleccion =>
  mandato > eleccion.servidores[quien].mandato
    ? conServidor(eleccion, quien, { mandato, voto: null, candidata: false })
    : eleccion;

/** Se le ha acabado el plazo: se presenta con un mandato más. */
function sePresenta(eleccion: Eleccion, quien: Maquina, cuando: number): Eleccion {
  const mandato = eleccion.servidores[quien].mandato + 1;
  const yaEsta = eleccion.mandatos.some(({ numero }) => numero === mandato);
  const plazos: Mandato['plazos'] = {
    s2: eleccion.servidores.s2.espera,
    s3: eleccion.servidores.s3.espera,
    s4: eleccion.servidores.s4.espera,
    s5: eleccion.servidores.s5.espera,
  };
  const abierto: Eleccion = yaEsta
    ? eleccion
    : {
        ...eleccion,
        mandatos: [
          ...eleccion.mandatos,
          { numero: mandato, plazos, candidatas: [], peticiones: [], gana: null },
        ],
      };
  const presentada = enElMandato(
    ponerPlazo(conServidor(abierto, quien, { mandato, voto: quien, candidata: true }), quien, cuando),
    mandato,
    (uno) => ({ ...uno, candidatas: [...uno.candidatas, { quien, cuando, votos: 1 }] }),
  );
  return MAQUINAS.filter((otra) => otra !== quien).reduce((ahora, otra) => {
    const viaje = entre(ahora.azar, VIAJE.desde, VIAJE.hasta);
    return {
      ...ahora,
      azar: viaje.azar,
      pendientes: [
        ...ahora.pendientes,
        { que: 'pide', de: quien, a: otra, mandato, sale: cuando, cuando: cuando + viaje.valor },
      ],
    };
  }, presentada);
}

function lePiden(eleccion: Eleccion, peticion: Extract<Pendiente, { que: 'pide' }>): Eleccion {
  const { de, a, mandato, sale, cuando } = peticion;
  const enterada = seEntera(eleccion, a, mandato);
  const suyo = enterada.servidores[a];
  const vota = suyo.mandato === mandato && (suyo.voto === null || suyo.voto === de);
  const votado = vota ? ponerPlazo(conServidor(enterada, a, { voto: de }), a, cuando) : enterada;
  const viaje = entre(votado.azar, VIAJE.desde, VIAJE.hasta);
  const vuelve = cuando + viaje.valor;
  return enElMandato(
    {
      ...votado,
      azar: viaje.azar,
      pendientes: [
        ...votado.pendientes,
        { que: 'contesta', de: a, a: de, mandato, suyo: suyo.mandato, vota, cuando: vuelve },
      ],
    },
    mandato,
    (uno) => ({ ...uno, peticiones: [...uno.peticiones, { de, a, sale, llega: cuando, vota, vuelve }] }),
  );
}

function leContestan(eleccion: Eleccion, respuesta: Extract<Pendiente, { que: 'contesta' }>): Eleccion {
  const { a: quien, mandato, suyo, vota, cuando } = respuesta;
  const enterada = seEntera(eleccion, quien, suyo);
  const { candidata, mandato: elDeAhora } = enterada.servidores[quien];
  if (!candidata || elDeAhora !== mandato || !vota) return enterada;
  return enElMandato(enterada, mandato, (uno) => {
    const candidatas = uno.candidatas.map((una) =>
      una.quien === quien ? { ...una, votos: una.votos + 1 } : una,
    );
    const llega = candidatas.some((una) => una.quien === quien && una.votos === MAYORIA);
    return { ...uno, candidatas, gana: uno.gana ?? (llega ? { quien, cuando } : null) };
  });
}

/** Lo primero que va a ocurrir. */
const elPrimero = ({ pendientes }: Eleccion): Pendiente | undefined =>
  pendientes.reduce<Pendiente | undefined>(
    (antes, uno) => (antes === undefined || uno.cuando < antes.cuando ? uno : antes),
    undefined,
  );

export const quienManda = ({ mandatos }: Eleccion): Maquina | null =>
  mandatos.find(({ gana }) => gana !== null)?.gana?.quien ?? null;

/** Lo que se lleva sin líder. */
export const sinLider = ({ ahora, seApaga }: Eleccion): number => Math.max(0, ahora - seApaga);

export const haAcabado = (eleccion: Eleccion): boolean =>
  quienManda(eleccion) !== null || sinLider(eleccion) >= TOPE;

/** Todo lo que pasa hasta que alguien gana o hasta que otra se presenta con un mandato nuevo. */
export function unMandato(eleccion: Eleccion): Eleccion {
  let ahora = eleccion;
  for (let sigue = elPrimero(ahora); sigue !== undefined && !haAcabado(ahora); sigue = elPrimero(ahora)) {
    const ultimo = ahora.mandatos.at(-1)?.numero ?? 1;
    if (
      sigue.que === 'vence' &&
      ahora.mandatos.length > eleccion.mandatos.length &&
      ahora.servidores[sigue.quien].mandato + 1 > ultimo
    )
      return ahora;
    const pasado: Pendiente = sigue;
    const sinEl: Eleccion = {
      ...ahora,
      ahora: pasado.cuando,
      pendientes: ahora.pendientes.filter((uno) => uno !== pasado),
    };
    ahora =
      pasado.que === 'vence'
        ? sePresenta(sinEl, pasado.quien, pasado.cuando)
        : pasado.que === 'pide'
          ? lePiden(sinEl, pasado)
          : leContestan(sinEl, pasado);
  }
  return ahora;
}

/** Hasta el final, sin parar en cada mandato. */
export function hastaElFinal(eleccion: Eleccion): Eleccion {
  let ahora = eleccion;
  while (!haAcabado(ahora)) ahora = unMandato(ahora);
  return ahora;
}

/** Lo que salió en el capítulo con mil pruebas de cada margen (cien sin ninguno). `null` es más de diez segundos. */
export const MEDIDAS: Readonly<Record<Margen, { readonly mitad: number | null; readonly primera: number }>> =
  {
    0: { mitad: null, primera: 0 },
      5: { mitad: 1665, primera: 0 },
    25: { mitad: 165, primera: 23 },
    50: { mitad: 150, primera: 52 },
    150: { mitad: 164, primera: 83 },
  };
