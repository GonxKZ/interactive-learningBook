/** Un grupo de servidores, los mensajes que van de uno a otro y lo que hay que recordar para vigilarlo. */
import { SIN_HORA, redVacia } from '../comun/red.ts';
import type { CondicionesDeRed, Mensaje, Red } from '../comun/red.ts';
import { sortearEntero } from '../comun/sorteo.ts';
import type { AccionDeRaft } from './acciones.ts';
import { mayoriaDe, nombrarLider, servidorNuevo } from './reglas.ts';
import type { Carga, Condiciones, Entrada, IdServidor, Regla, Servidor } from './reglas.ts';

/**
 * Cuánto avanza la escena en cada paso.
 *
 * - `reloj`: el tiempo corre en milisegundos, y un paso llega hasta lo siguiente que cambia algo.
 * - `mensaje`: no hay reloj. Cada paso entrega un mensaje, y se puede elegir cuál llega antes.
 * - `ronda`: no hay reloj. Un paso es una votación entera, o una entrega con su respuesta.
 */
export type Grano = 'reloj' | 'mensaje' | 'ronda';

export interface Intervalo {
  readonly minimo: number;
  readonly maximo: number;
}

/** Hasta dónde llega una escena sin reloj cuando nadie interviene. */
export interface Topes {
  readonly mandato: number;
  readonly ordenes: number;
  readonly reinicios: number;
}

/** Algo que está previsto que ocurra: a su hora si hay reloj y, si no, cuando le toque el turno. */
export interface Previsto {
  readonly en: number;
  readonly accion: AccionDeRaft;
}

/** Lo que no cambia mientras dura la escena. */
export interface Condicionado {
  readonly grano: Grano;
  readonly semilla: number;
  /** De dónde se sortea el plazo para presentarse. */
  readonly plazo: Intervalo;
  /** Cada cuánto manda el líder un latido. */
  readonly latido: number;
  readonly viaje: Intervalo;
  readonly perdida: number;
  readonly quitadas: readonly Regla[];
  readonly topes: Topes;
  /** Sin reloj, a quién llega una candidatura: a todos los que alcanza o a los justos para una mayoría. */
  readonly alcance: 'todos' | 'justos';
}

/** Cómo está un servidor al empezar la escena. */
export interface Partida {
  readonly id: IdServidor;
  readonly mandato: number;
  readonly voto: IdServidor | null;
  /** El mandato de cada entrada de su registro. */
  readonly registro: readonly number[];
  readonly lider: boolean;
  /** Si es líder, cuántas entradas tenía al ganar. Las demás las ha apuntado después y no las ha mandado. */
  readonly alGanar?: number;
}

export interface ConfiguracionDeRaft extends Condicionado {
  readonly servidores: readonly Partida[];
  /** Cuántas entradas del principio están ya confirmadas, y lo saben todos los que las tienen. */
  readonly confirmadas: number;
  readonly guion: readonly Previsto[];
}

/** Una orden que algún servidor ha aplicado: la primera que se aplicó en su posición. */
export interface Confirmada extends Entrada {
  /** El mandato de quien la confirmó. */
  readonly en: number;
}

/** Lo que ha pasado hasta ahora y ya no se puede leer en los servidores. */
export interface Historia {
  /** Quién ha ganado cada mandato, por orden. */
  readonly lideres: readonly { readonly mandato: number; readonly quienes: readonly IdServidor[] }[];
  readonly confirmadas: readonly Confirmada[];
  /**
   * Las órdenes por las que un cliente ha recibido un sí, en el orden en que se lo han dado. Solo contesta el líder
   * que la apuntó: si la confirma otro después, a quien la pidió ya no le espera nadie.
   */
  readonly contestadas: readonly number[];
  /** Las veces que un servidor ha aplicado, en una posición, algo distinto de lo que ya había aplicado otro. */
  readonly choques: readonly {
    readonly servidor: IdServidor;
    readonly posicion: number;
    readonly orden: number;
  }[];
  /** El líder que ha borrado algo de su propio registro, si lo ha habido. */
  readonly borro: IdServidor | null;
}

export type MensajeDeRaft = Mensaje<IdServidor, Carga>;

export interface EstadoDeRaft {
  readonly escena: Condicionado;
  /** Milisegundos desde el principio. */
  readonly ahora: number;
  readonly servidores: readonly Servidor[];
  readonly red: Red<IdServidor, Carga>;
  readonly guion: readonly Previsto[];
  /** Cuántas órdenes han pedido los clientes. */
  readonly ordenes: number;
  readonly reinicios: number;
  /** Cuántas veces ha vuelto un servidor con el disco vacío, que es algo con lo que Raft no cuenta. */
  readonly discosVacios: number;
  readonly historia: Historia;
}

export const hayReloj = ({ escena }: Pick<EstadoDeRaft, 'escena'>): boolean => escena.grano === 'reloj';

export const grupoDe = ({ servidores }: Pick<EstadoDeRaft, 'servidores'>): readonly IdServidor[] =>
  servidores.map(({ id }) => id);

export const condicionesDe = (estado: EstadoDeRaft): Condiciones => ({
  grupo: grupoDe(estado),
  quitadas: estado.escena.quitadas,
});

export const condicionesDeRed = ({ escena }: EstadoDeRaft): CondicionesDeRed => ({
  semilla: escena.semilla,
  viaje: escena.grano === 'reloj' ? escena.viaje : null,
  perdida: escena.perdida,
});

export const buscarServidor = (
  { servidores }: Pick<EstadoDeRaft, 'servidores'>,
  id: string,
): Servidor | undefined => servidores.find((servidor) => servidor.id === id);

export const encendidos = ({ servidores }: Pick<EstadoDeRaft, 'servidores'>): readonly Servidor[] =>
  servidores.filter(({ encendido }) => encendido);

/** Los que se tienen por líderes, del mandato más alto al más bajo. Puede haber dos, si uno no se ha enterado. */
export const lideres = (estado: Pick<EstadoDeRaft, 'servidores'>): readonly Servidor[] =>
  estado.servidores
    .filter(({ papel }) => papel === 'lider')
    .toSorted((uno, otro) => otro.mandato - uno.mandato);

export const mayoria = ({ servidores }: Pick<EstadoDeRaft, 'servidores'>): number =>
  mayoriaDe(servidores.length);

/** Pone en marcha el plazo de un servidor, con un sorteo nuevo. Sin reloj no hay plazos. */
export function conPlazo(
  servidor: Servidor,
  { grano, semilla, plazo }: Condicionado,
  ahora: number,
): Servidor {
  if (grano !== 'reloj') return servidor;
  const plazos = servidor.plazos + 1;
  const dura = sortearEntero(semilla, `plazo ${servidor.id} ${plazos}`, plazo.minimo, plazo.maximo);
  return { ...servidor, plazos, vence: ahora + dura };
}

const mismaEntrada = (una: Entrada | undefined, otra: Entrada | undefined): boolean =>
  una?.mandato === otra?.mandato && una?.orden === otra?.orden;

/** Si un registro es otro con algo añadido detrás, o el mismo. */
export const continua = (largo: readonly Entrada[], corto: readonly Entrada[]): boolean =>
  largo.length >= corto.length && corto.every((entrada, orden) => mismaEntrada(entrada, largo[orden]));

function conVictoria(historia: Historia, { id, mandato }: Servidor): Historia {
  const quienes = historia.lideres.find((uno) => uno.mandato === mandato)?.quienes ?? [];
  if (quienes.includes(id)) return historia;
  const otros = historia.lideres.filter((uno) => uno.mandato !== mandato);
  return {
    ...historia,
    lideres: [...otros, { mandato, quienes: [...quienes, id].toSorted() }].toSorted(
      (uno, otro) => uno.mandato - otro.mandato,
    ),
  };
}

function conAplicadas(historia: Historia, antes: Servidor, ahora: Servidor): Historia {
  const confirmadas = [...historia.confirmadas];
  const choques = [...historia.choques];
  const contestadas = [...historia.contestadas];
  ahora.letrero.slice(antes.letrero.length).forEach((orden, indice) => {
    const posicion = antes.letrero.length + indice + 1;
    const primera = confirmadas[posicion - 1];
    if (ahora.papel === 'lider' && ahora.registro[posicion - 1]?.mandato === ahora.mandato) {
      contestadas.push(orden);
    }
    if (primera === undefined) {
      const mandato = ahora.registro[posicion - 1]?.mandato ?? ahora.mandato;
      confirmadas.push({ mandato, orden, en: ahora.mandato });
    } else if (primera.orden !== orden) {
      const repetido = choques.some((uno) => uno.servidor === ahora.id && uno.posicion === posicion);
      if (!repetido) choques.push({ servidor: ahora.id, posicion, orden });
    }
  });
  return { ...historia, confirmadas, contestadas, choques };
}

/** Cambia un servidor y apunta en la historia lo que haya que recordar de ese cambio. */
export function conServidor(estado: EstadoDeRaft, nuevo: Servidor): EstadoDeRaft {
  const antes = buscarServidor(estado, nuevo.id);
  if (antes === undefined || antes === nuevo) return estado;
  let { historia } = estado;
  if (nuevo.papel === 'lider' && (antes.papel !== 'lider' || antes.mandato !== nuevo.mandato)) {
    historia = conVictoria(historia, nuevo);
  }
  if (nuevo.letrero.length > antes.letrero.length) historia = conAplicadas(historia, antes, nuevo);
  if (antes.papel === 'lider' && nuevo.papel === 'lider' && !continua(nuevo.registro, antes.registro)) {
    historia = { ...historia, borro: nuevo.id };
  }
  return {
    ...estado,
    historia,
    servidores: estado.servidores.map((servidor) => (servidor.id === nuevo.id ? nuevo : servidor)),
  };
}

/**
 * Qué orden hay en cada entrada de unos registros escritos solo con mandatos. Un líder pone una sola
 * entrada en cada posición, así que en el mismo mandato y la misma posición hay siempre la misma orden.
 */
function ordenesDe(partidas: readonly Partida[]): ReadonlyMap<string, number> {
  const claves = partidas
    .flatMap(({ registro }) => registro.map((mandato, indice) => ({ mandato, indice })))
    .toSorted((uno, otro) => uno.mandato - otro.mandato || uno.indice - otro.indice)
    .map(({ mandato, indice }) => `${mandato}/${indice}`);
  return new Map([...new Set(claves)].map((clave, orden) => [clave, orden]));
}

export function iniciar(configuracion: ConfiguracionDeRaft): EstadoDeRaft {
  const { servidores: partidas, confirmadas, guion, ...escena } = configuracion;
  const ordenes = ordenesDe(partidas);
  const reloj = escena.grano === 'reloj';
  const servidores = partidas.map(({ id, mandato, voto, registro: mandatos }): Servidor => {
    const registro = mandatos.map((suyo, indice): Entrada => ({
      mandato: suyo,
      orden: ordenes.get(`${suyo}/${indice}`) ?? 0,
    }));
    const confirmado = Math.min(confirmadas, registro.length);
    const letrero = registro.slice(0, confirmado).map(({ orden }) => orden);
    const servidor = { ...servidorNuevo(id, SIN_HORA), mandato, voto, registro, confirmado, letrero };
    return conPlazo(servidor, escena, 0);
  });
  const masLargo = servidores.toSorted((uno, otro) => otro.confirmado - uno.confirmado)[0];
  const yaConfirmadas = masLargo?.registro.slice(0, masLargo.confirmado) ?? [];
  const estado: EstadoDeRaft = {
    escena,
    ahora: reloj ? 0 : SIN_HORA,
    servidores,
    red: redVacia(),
    guion,
    ordenes: ordenes.size,
    reinicios: 0,
    discosVacios: 0,
    historia: {
      lideres: [],
      confirmadas: yaConfirmadas.map((entrada) => ({ ...entrada, en: entrada.mandato })),
      contestadas: yaConfirmadas.map(({ orden }) => orden),
      choques: [],
      borro: null,
    },
  };
  return partidas
    .filter(({ lider }) => lider)
    .reduce((con, { id, alGanar }) => {
      const elegido = buscarServidor(con, id);
      if (elegido === undefined) return con;
      // El primer latido sale nada más empezar.
      const recienElegido = { ...elegido, registro: elegido.registro.slice(0, alGanar) };
      const alFrente = {
        ...nombrarLider(recienElegido, condicionesDe(con)),
        registro: elegido.registro,
        vence: reloj ? 0 : SIN_HORA,
      };
      return conServidor(con, alFrente);
    }, estado);
}

/** Las letras con las que se nombran las órdenes. Falta la Y, porque «X y Y» se lee mal. */
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXZ';

/** «A» para la primera orden, «Z» para la que hace veinticinco y «AA» para la siguiente. */
export function letraDe(orden: number): string {
  const resto = LETRAS.charAt(orden % LETRAS.length);
  return orden < LETRAS.length ? resto : `${letraDe(Math.floor(orden / LETRAS.length) - 1)}${resto}`;
}

export const leer = (ordenes: readonly number[]): string => ordenes.map(letraDe).join('');
