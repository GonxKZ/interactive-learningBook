/**
 * Un ejecutor con su cola, unas tareas y un hilo por temporizador. En la cola hay turnos, y cada turno es una pregunta.
 * Solo entra uno nuevo cuando alguien usa un despertador.
 */
import { NOMBRES } from './nombres.ts';

export interface Configuracion {
  /** Los milisegundos que espera cada tarea. */
  readonly esperas: readonly number[];
  /** Las tareas, por su número, cuyo temporizador no se guarda el despertador. */
  readonly sinAviso: readonly number[];
}

export interface Tarea {
  readonly espera: number;
  /** Si su temporizador se guarda el despertador cuando contesta que todavía no. */
  readonly seLoGuarda: boolean;
  readonly futuro: 'sin-empezar' | 'corriendo' | 'esperando' | 'acabado';
  /** Cuándo suena su temporizador, desde que existe. */
  readonly suena: number | null;
  readonly haSonado: boolean;
  /** El temporizador tiene un despertador y no lo ha usado. */
  readonly conDespertador: boolean;
  readonly preguntas: number;
  readonly avisos: number;
}

/** Un sitio en la cola. Una tarea puede tener más de uno. */
export interface Turno {
  readonly numero: number;
  readonly tarea: number;
}

export interface Estado {
  readonly tareas: readonly Tarea[];
  readonly cola: readonly Turno[];
  readonly atiende: Turno | null;
  /** Milisegundos desde que empezó. */
  readonly ahora: number;
  readonly salida: readonly string[];
  readonly acabado: boolean;
  readonly siguienteTurno: number;
}

export type Accion =
  | { readonly tipo: 'preguntar' }
  | { readonly tipo: 'contestar' }
  | { readonly tipo: 'sonar'; readonly tarea: number }
  | { readonly tipo: 'acabar' }
  /** Lo hace el lector: usa una copia del despertador cuando quiere. */
  | { readonly tipo: 'avisar'; readonly tarea: number };

/* — La configuración —————————————————————————————————————————————————————— */

export const ESPERA = { minima: 50, maxima: 500, salto: 50 } as const;
/** Los turnos que puede tener a la vez una tarea en la cola del dibujo. */
const CABEN = 2;

const encajar = (milisegundos: number): number =>
  Number.isFinite(milisegundos)
    ? Math.min(ESPERA.maxima, Math.max(ESPERA.minima, Math.round(milisegundos)))
    : 100;

export function iniciar({ esperas, sinAviso }: Configuracion): Estado {
  const tareas = esperas.slice(0, NOMBRES.length).map((espera, numero): Tarea => ({
    espera: encajar(espera),
    seLoGuarda: !sinAviso.includes(numero),
    futuro: 'sin-empezar',
    suena: null,
    haSonado: false,
    conDespertador: false,
    preguntas: 0,
    avisos: 0,
  }));
  return {
    tareas,
    cola: tareas.map((_, tarea) => ({ numero: tarea + 1, tarea })),
    atiende: null,
    ahora: 0,
    salida: [],
    acabado: false,
    siguienteTurno: tareas.length + 1,
  };
}

/* — Lo que puede pasar ————————————————————————————————————————————————————— */

/** Los hilos que siguen durmiendo, con lo que les falta. */
const hilos = ({ tareas, ahora }: Estado): readonly { readonly tarea: number; readonly falta: number }[] =>
  tareas.flatMap(({ suena, haSonado }, tarea) =>
    suena === null || haSonado ? [] : [{ tarea, falta: suena - ahora }],
  );

/** Mientras hay algo en la cola, el tiempo no pasa. Dos hilos que acaban a la vez pueden avisar en cualquier orden. */
export function alternativas(estado: Estado): readonly Accion[] {
  if (estado.acabado) return [];
  if (estado.atiende !== null) return [{ tipo: 'contestar' }];
  const hayCola = estado.cola.length > 0;
  if (!hayCola && estado.tareas.every(({ futuro }) => futuro === 'acabado')) return [{ tipo: 'acabar' }];
  const duermen = hilos(estado);
  const plazo = hayCola ? 0 : Math.min(...duermen.map(({ falta }) => falta));
  const suenan = duermen.flatMap(({ tarea, falta }): readonly Accion[] =>
    falta <= plazo ? [{ tipo: 'sonar', tarea }] : [],
  );
  return hayCola ? [...suenan, { tipo: 'preguntar' }] : suenan;
}

/** Cualquiera a quien la tarea le haya dado una copia del despertador puede usarla, haga falta o no. */
export const avisos = (estado: Estado): readonly Accion[] =>
  estado.acabado
    ? []
    : estado.tareas.flatMap(({ preguntas }, tarea): readonly Accion[] =>
        preguntas > 0 && estado.cola.filter((turno) => turno.tarea === tarea).length < CABEN
          ? [{ tipo: 'avisar', tarea }]
          : [],
      );

const cambiar = (estado: Estado, numero: number, cambios: Partial<Tarea>): readonly Tarea[] =>
  estado.tareas.map((tarea, lugar) => (lugar === numero ? { ...tarea, ...cambios } : tarea));

/** Lo único que hace un despertador: pedir turno. */
const despertar = (estado: Estado, tarea: number): Estado => ({
  ...estado,
  cola: [...estado.cola, { numero: estado.siguienteTurno, tarea }],
  siguienteTurno: estado.siguienteTurno + 1,
  tareas: cambiar(estado, tarea, { avisos: (estado.tareas[tarea]?.avisos ?? 0) + 1 }),
});

/** Lo que hace `cuece` desde que le preguntan hasta que contesta. */
function contestar(estado: Estado, numero: number, tarea: Tarea): Estado {
  const nombre = NOMBRES[numero]?.nombre ?? '';
  const suelto = { ...estado, atiende: null };
  if (tarea.futuro === 'acabado') return suelto;
  if (tarea.haSonado)
    return {
      ...suelto,
      tareas: cambiar(estado, numero, { futuro: 'acabado' }),
      salida: [...estado.salida, `${nombre}: listo`],
    };
  const espera = { futuro: 'esperando', conDespertador: tarea.seLoGuarda } as const;
  return tarea.suena === null
    ? {
        ...suelto,
        tareas: cambiar(estado, numero, { ...espera, suena: estado.ahora + tarea.espera }),
        salida: [...estado.salida, `${nombre}: al fuego`],
      }
    : { ...suelto, tareas: cambiar(estado, numero, espera) };
}

function sonar(estado: Estado, numero: number): Estado {
  const tarea = estado.tareas[numero];
  const tocado = {
    ...estado,
    ahora: Math.max(estado.ahora, tarea?.suena ?? 0),
    tareas: cambiar(estado, numero, { haSonado: true, conDespertador: false }),
  };
  return tarea?.conDespertador === true ? despertar(tocado, numero) : tocado;
}

function preguntar(estado: Estado): Estado {
  const [turno, ...cola] = estado.cola;
  const tarea = turno === undefined ? undefined : estado.tareas[turno.tarea];
  if (turno === undefined || tarea === undefined) return estado;
  const { futuro, preguntas } = tarea;
  return {
    ...estado,
    cola,
    atiende: turno,
    tareas: cambiar(estado, turno.tarea, {
      preguntas: preguntas + 1,
      futuro: futuro === 'acabado' ? 'acabado' : 'corriendo',
    }),
  };
}

export function aplicar(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case 'preguntar':
      return preguntar(estado);
    case 'contestar': {
      const { atiende } = estado;
      const tarea = atiende === null ? undefined : estado.tareas[atiende.tarea];
      return atiende === null || tarea === undefined ? estado : contestar(estado, atiende.tarea, tarea);
    }
    case 'sonar':
      return sonar(estado, accion.tarea);
    case 'avisar':
      return despertar(estado, accion.tarea);
    case 'acabar':
      return { ...estado, acabado: true, salida: [...estado.salida, 'no queda nada por hacer'] };
  }
}

const quien = (accion: Accion): number | null => ('tarea' in accion ? accion.tarea : null);
export const puede = (estado: Estado, accion: Accion): boolean =>
  [...alternativas(estado), ...avisos(estado)].some(
    (una) => una.tipo === accion.tipo && quien(una) === quien(accion),
  );

/** Ha dejado de haber quien llene la cola, y queda alguna tarea a medias. */
export const duermeParaSiempre = (estado: Estado): boolean =>
  !estado.acabado && alternativas(estado).length === 0;
