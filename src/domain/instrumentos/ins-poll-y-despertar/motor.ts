/**
 * El ejecutor de `ejemplos/futuros-y-pin/ejecutor`, con su cola, sus tareas y un hilo por temporizador. De cada tarea
 * circula una ficha, que en el programa es un `Arc<Tarea>`: en la cola pide turno y en un temporizador es su despertador.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { NOMBRES, contar, loQueToca } from './textos.ts';

export interface Configuracion {
  /** Los milisegundos que espera cada tarea. */
  readonly esperas: readonly number[];
  /** Si el temporizador se guarda el despertador cuando contesta que todavía no. */
  readonly guarda: boolean;
}

export interface Tarea {
  readonly espera: number;
  readonly futuro: 'sin-empezar' | 'corriendo' | 'esperando' | 'acabado' | 'destruido';
  /** Dónde está su ficha. `null`, si ya no la tiene nadie. */
  readonly ficha: 'cola' | 'preguntando' | 'temporizador' | null;
  /** Cuándo suena su temporizador, desde que existe. */
  readonly suena: number | null;
  readonly haSonado: boolean;
  readonly preguntas: number;
}

export interface Estado {
  readonly guarda: boolean;
  readonly tareas: readonly Tarea[];
  /** Las tareas que esperan turno, por su número. */
  readonly cola: readonly number[];
  readonly preguntando: number | null;
  /** Milisegundos desde que empezó. */
  readonly ahora: number;
  readonly salida: readonly string[];
  readonly acabado: boolean;
}

export type Accion =
  | { readonly tipo: 'preguntar' }
  | { readonly tipo: 'contestar' }
  | { readonly tipo: 'sonar'; readonly tarea: number }
  | { readonly tipo: 'acabar' };

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

/* — La configuración —————————————————————————————————————————————————————— */

export const ESPERA = { minima: 50, maxima: 500, salto: 50 } as const;

const encajar = (milisegundos: number): number =>
  Number.isFinite(milisegundos)
    ? Math.min(ESPERA.maxima, Math.max(ESPERA.minima, Math.round(milisegundos)))
    : 100;

const iniciar = ({ esperas, guarda }: Configuracion): Estado => {
  const tareas = esperas.slice(0, NOMBRES.length).map((espera): Tarea => ({
    espera: encajar(espera),
    futuro: 'sin-empezar',
    ficha: 'cola',
    suena: null,
    haSonado: false,
    preguntas: 0,
  }));
  return {
    guarda,
    tareas,
    cola: tareas.map((_, numero) => numero),
    preguntando: null,
    ahora: 0,
    salida: [],
    acabado: false,
  };
};

/* — Lo que puede pasar ————————————————————————————————————————————————————— */

/** Los hilos que están durmiendo y tienen a quien despertar, con lo que falta para que suenen. */
const durmiendo = ({
  tareas,
  ahora,
}: Estado): readonly { readonly tarea: number; readonly falta: number }[] =>
  tareas.flatMap(({ ficha, suena }, tarea) =>
    ficha === 'temporizador' && suena !== null ? [{ tarea, falta: suena - ahora }] : [],
  );

/** Mientras hay algo en la cola, el tiempo no pasa. Dos hilos que acaban a la vez pueden avisar en cualquier orden. */
function alternativas(estado: Estado): readonly Accion[] {
  if (estado.acabado) return [];
  if (estado.preguntando !== null) return [{ tipo: 'contestar' }];
  const hilos = durmiendo(estado);
  const hayCola = estado.cola.length > 0;
  const plazo = hayCola ? 0 : Math.min(...hilos.map(({ falta }) => falta));
  const suenan = hilos.flatMap(({ tarea, falta }): readonly Accion[] =>
    falta <= plazo ? [{ tipo: 'sonar', tarea }] : [],
  );
  if (hayCola) return [...suenan, { tipo: 'preguntar' }];
  return suenan.length > 0 ? suenan : [{ tipo: 'acabar' }];
}

const cambiar = (estado: Estado, numero: number, cambios: Partial<Tarea>): readonly Tarea[] =>
  estado.tareas.map((tarea, lugar) => (lugar === numero ? { ...tarea, ...cambios } : tarea));

/** Lo que hace `cuece` desde que le preguntan hasta que contesta. */
function contestar(estado: Estado, numero: number, tarea: Tarea): Estado {
  const nombre = NOMBRES[numero]?.nombre ?? '';
  const despues = { ...estado, preguntando: null };
  if (tarea.haSonado) {
    return {
      ...despues,
      tareas: cambiar(estado, numero, { futuro: 'acabado', ficha: null }),
      salida: [...estado.salida, `${nombre}: listo`],
    };
  }
  return {
    ...despues,
    tareas: cambiar(estado, numero, {
      futuro: estado.guarda ? 'esperando' : 'destruido',
      ficha: estado.guarda ? 'temporizador' : null,
      suena: estado.ahora + tarea.espera,
    }),
    salida: [...estado.salida, `${nombre}: al fuego`],
  };
}

function aplicar(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case 'preguntar': {
      const [numero, ...cola] = estado.cola;
      const tarea = numero === undefined ? undefined : estado.tareas[numero];
      if (numero === undefined || tarea === undefined) return estado;
      const { preguntas } = tarea;
      return {
        ...estado,
        cola,
        preguntando: numero,
        tareas: cambiar(estado, numero, {
          ficha: 'preguntando',
          futuro: 'corriendo',
          preguntas: preguntas + 1,
        }),
      };
    }
    case 'contestar': {
      const { preguntando } = estado;
      const tarea = preguntando === null ? undefined : estado.tareas[preguntando];
      return preguntando === null || tarea === undefined ? estado : contestar(estado, preguntando, tarea);
    }
    case 'sonar':
      return {
        ...estado,
        ahora: Math.max(estado.ahora, estado.tareas[accion.tarea]?.suena ?? 0),
        cola: [...estado.cola, accion.tarea],
        tareas: cambiar(estado, accion.tarea, { ficha: 'cola', haSonado: true }),
      };
    case 'acabar':
      return { ...estado, acabado: true, salida: [...estado.salida, 'no queda nada por hacer'] };
  }
}

const esLaMisma = (una: Accion, otra: Accion): boolean =>
  una.tipo === otra.tipo && (una.tipo !== 'sonar' || otra.tipo !== 'sonar' || una.tarea === otra.tarea);

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (!alternativas(antes).some((una) => esLaMisma(una, accion)))
    return {
      estado: antes,
      sucesos: [
        { texto: antes.acabado ? 'El ejecutor ya ha acabado.' : 'Eso ahora no puede ocurrir.', piezas: [] },
      ],
    };
  const estado = aplicar(antes, accion);
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ texto: contar(antes, accion), piezas: cambiadas }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-poll-y-despertar',
  iniciar,
  reducir,
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) => loQueToca(accion, estado),
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'toda tarea sin acabar tiene a alguien que la devolverá a la cola',
      seCumple: ({ tareas }) => tareas.every(({ futuro, ficha }) => futuro === 'acabado' || ficha !== null),
      exigible: ({ guarda }) => guarda,
    },
    {
      nombre: 'a una tarea que espera no se le pregunta hasta que suena su temporizador',
      seCumple: ({ tareas }) => tareas.every(({ haSonado, preguntas }) => preguntas <= (haSonado ? 2 : 1)),
    },
    {
      nombre: 'en la cola están las tareas que piden turno, y cada una solo una vez',
      seCumple: ({ tareas, cola }) =>
        new Set(cola).size === cola.length &&
        tareas.every(({ ficha }, numero) => (ficha === 'cola') === cola.includes(numero)),
    },
  ],
};
