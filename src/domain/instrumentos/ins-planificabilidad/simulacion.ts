/**
 * El reparto de un procesador entre tareas periódicas, con una de las dos reglas clásicas. Cada paso deja
 * correr a quien le toca hasta que ocurre algo: acaba, vence un plazo o llega otro trabajo.
 */
import { hiperperiodo, masFrecuente, type Pedida } from './cuentas.ts';

/** `rm`: más prioridad cuanto más corto el periodo. `edf`: primero, quien tiene el plazo más cerca. */
export type Regla = 'rm' | 'edf';

export interface Configuracion {
  readonly regla: Regla;
  readonly tareas: readonly Pedida[];
}

export interface TareaViva extends Pedida {
  /** Lo que le falta al trabajo que tiene entre manos; 0 si ha acabado. */
  readonly queda: number;
  /** Cuándo llegó ese trabajo. */
  readonly llego: number;
  readonly hechos: number;
  readonly incumplidos: number;
  /** Lo más que ha tardado en acabar un trabajo suyo. */
  readonly peorRespuesta: number;
}

/** Un trabajo que no tenía el procesador y lo quería. */
export interface Espera {
  readonly tarea: number;
  readonly plazo: number;
}

export interface Tramo {
  readonly tarea: number;
  readonly desde: number;
  readonly hasta: number;
  /** Cuándo había llegado el trabajo en el que se gastó. */
  readonly llego: number;
  readonly esperaban: readonly Espera[];
}

/** Un trabajo que ya no está entre manos, porque ha acabado o porque ha vencido su plazo. */
export interface Cerrado {
  readonly tarea: number;
  readonly llego: number;
  readonly plazo: number;
  /** `null` si venció el plazo sin que acabara. */
  readonly acabo: number | null;
  /** Lo que se tiró. */
  readonly faltaba: number;
}

export interface Estado {
  readonly regla: Regla;
  readonly tareas: readonly TareaViva[];
  readonly ahora: number;
  /** Cuándo vuelven a llegar todas a la vez. */
  readonly coinciden: number;
  /** Hasta dónde se cuenta: ese momento, o 1000 si tardan más. */
  readonly hasta: number;
  /** Algún trabajo ha necesitado más de lo que decía su tarea. */
  readonly alargada: boolean;
  readonly ocioso: number;
  readonly diario: readonly Tramo[];
  /** Los trabajos que ya no están entre manos, en el orden en que se cerraron. */
  readonly cerrados: readonly Cerrado[];
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'alargar'; readonly tarea: number };

interface De {
  readonly tarea: number;
  readonly nombre: string;
}

export type Suceso =
  | (De & { readonly tipo: 'corre'; readonly desde: number; readonly hasta: number })
  | { readonly tipo: 'descansa'; readonly desde: number; readonly hasta: number }
  | (De & { readonly tipo: 'acaba'; readonly ahora: number; readonly respuesta: number })
  | (De & { readonly tipo: 'incumple'; readonly ahora: number; readonly faltaba: number })
  | (De & { readonly tipo: 'llega'; readonly ahora: number; readonly plazo: number })
  | (De & { readonly tipo: 'se-alarga'; readonly queda: number })
  | (De & { readonly tipo: 'ya-habia-acabado' })
  | { readonly tipo: 'se-acabo'; readonly ahora: number; readonly coinciden: number }
  | { readonly tipo: 'no-existe' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const HORIZONTE = 1000;

const entero = (valor: number): number => (Number.isFinite(valor) ? Math.max(1, Math.trunc(valor)) : 1);

export function iniciar({ regla, tareas }: Configuracion): Estado {
  const pedidas = tareas.map(({ nombre, computo, periodo }) => ({
    nombre,
    computo: entero(computo),
    periodo: entero(periodo),
  }));
  const coinciden = pedidas.length === 0 ? 0 : hiperperiodo(pedidas);
  return {
    regla,
    tareas: pedidas.map((pedida) => ({
      ...pedida,
      queda: pedida.computo,
      llego: 0,
      hechos: 0,
      incumplidos: 0,
      peorRespuesta: 0,
    })),
    ahora: 0,
    coinciden,
    hasta: Math.min(HORIZONTE, coinciden),
    alargada: false,
    ocioso: 0,
    diario: [],
    cerrados: [],
  };
}

export const plazoDe = ({ llego, periodo }: TareaViva): number => llego + periodo;

/** A quién le toca; `null` si nadie tiene trabajo o ya se ha acabado la historia. */
export function elegida({ regla, tareas, ahora, hasta }: Estado): number | null {
  if (ahora >= hasta) return null;
  const antes = (una: number, otra: number): boolean => {
    const [a, b] = [tareas[una], tareas[otra]];
    if (regla === 'rm' || a === undefined || b === undefined) return masFrecuente(tareas, una, otra);
    return plazoDe(a) < plazoDe(b);
  };
  return tareas.reduce<number | null>(
    (mejor, { queda }, i) => (queda > 0 && (mejor === null || antes(i, mejor)) ? i : mejor),
    null,
  );
}

/** El próximo momento en que ocurre algo. */
export function proximo(estado: Estado): number {
  const { tareas, ahora, hasta } = estado;
  const corre = elegida(estado);
  const acaba = corre === null ? hasta : ahora + (tareas[corre]?.queda ?? 0);
  return Math.min(hasta, acaba, ...tareas.map(plazoDe));
}

const tramoDe = ({ tareas, ahora }: Estado, corre: number, hasta: number): Tramo => ({
  tarea: corre,
  desde: ahora,
  hasta,
  llego: tareas[corre]?.llego ?? 0,
  esperaban: tareas.flatMap((viva, tarea) =>
    tarea === corre || viva.queda === 0 ? [] : [{ tarea, plazo: plazoDe(viva) }],
  ),
});

function seguir(estado: Estado): Paso {
  const { ahora: desde, hasta: fin, coinciden } = estado;
  if (desde >= fin) return { estado, sucesos: [{ tipo: 'se-acabo', ahora: desde, coinciden }] };
  const corre = elegida(estado);
  const hasta = proximo(estado);
  const sucesos: Suceso[] =
    corre === null
      ? [{ tipo: 'descansa', desde, hasta }]
      : [{ tipo: 'corre', tarea: corre, nombre: estado.tareas[corre]?.nombre ?? '', desde, hasta }];

  const cerrados = [...estado.cerrados];
  const trabajadas = estado.tareas.map((viva, tarea): TareaViva => {
    if (tarea !== corre) return viva;
    const queda = viva.queda - (hasta - desde);
    if (queda > 0) return { ...viva, queda };
    const respuesta = hasta - viva.llego;
    sucesos.push({ tipo: 'acaba', tarea, nombre: viva.nombre, ahora: hasta, respuesta });
    cerrados.push({ tarea, llego: viva.llego, plazo: plazoDe(viva), acabo: hasta, faltaba: 0 });
    return {
      ...viva,
      queda,
      hechos: viva.hechos + 1,
      peorRespuesta: Math.max(viva.peorRespuesta, respuesta),
    };
  });

  const tareas = trabajadas.map((viva, tarea): TareaViva => {
    if (plazoDe(viva) !== hasta) return viva;
    const { nombre, queda, computo, periodo } = viva;
    const incumple = queda > 0;
    // Lo que faltaba se tira: empezar tarde el trabajo siguiente no arregla el anterior.
    if (incumple) {
      sucesos.push({ tipo: 'incumple', tarea, nombre, ahora: hasta, faltaba: queda });
      cerrados.push({ tarea, llego: viva.llego, plazo: hasta, acabo: null, faltaba: queda });
    }
    const incumplidos = viva.incumplidos + (incumple ? 1 : 0);
    if (hasta === fin) return { ...viva, incumplidos };
    sucesos.push({ tipo: 'llega', tarea, nombre, ahora: hasta, plazo: hasta + periodo });
    return { ...viva, incumplidos, queda: computo, llego: hasta };
  });

  return {
    estado: {
      ...estado,
      tareas,
      ahora: hasta,
      ocioso: estado.ocioso + (corre === null ? hasta - desde : 0),
      diario: corre === null ? estado.diario : [...estado.diario, tramoDe(estado, corre, hasta)],
      cerrados,
    },
    sucesos,
  };
}

function alargar(estado: Estado, tarea: number): Paso {
  const viva = estado.tareas[tarea];
  if (viva === undefined) return { estado, sucesos: [{ tipo: 'no-existe' }] };
  const { nombre } = viva;
  if (viva.queda === 0) return { estado, sucesos: [{ tipo: 'ya-habia-acabado', tarea, nombre }] };
  const queda = viva.queda + 1;
  return {
    estado: {
      ...estado,
      alargada: true,
      tareas: estado.tareas.map((otra, i) => (i === tarea ? { ...otra, queda } : otra)),
    },
    sucesos: [{ tipo: 'se-alarga', tarea, nombre, queda }],
  };
}

/** Acepta cualquier acción en cualquier estado. */
export const reducir = (estado: Estado, accion: Accion): Paso =>
  accion.tipo === 'seguir' ? seguir(estado) : alargar(estado, accion.tarea);

export const siguiente = ({ ahora, hasta }: Estado): Accion | null =>
  ahora >= hasta ? null : { tipo: 'seguir' };
