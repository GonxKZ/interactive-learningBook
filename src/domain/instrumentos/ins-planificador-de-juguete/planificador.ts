/**
 * El reparto de un procesador entre varias tareas, contado en milisegundos enteros.
 *
 * Un paso hace una de dos cosas: darle el procesador a otra tarea, que aquí no cuesta tiempo, o dejar
 * correr el reloj hasta lo siguiente que ocurra (alguien acaba, alguien despierta, llega un tic).
 */

/** Quién decide a quién le toca. */
export type Politica = 'superbucle' | 'cooperativa' | 'expropiativa';

/** Cada cuántos milisegundos le toca trabajar a una tarea, y cuánto procesador necesita cada vez. */
export interface Ritmo {
  readonly periodo: number;
  readonly trabajo: number;
}

export interface TareaPedida {
  readonly nombre: string;
  /** Un número mayor es más urgente, como en FreeRTOS. Un superbucle no la mira. */
  readonly prioridad: number;
  /** `null` si nunca espera nada: siempre tiene algo que calcular. */
  readonly ritmo: Ritmo | null;
}

export interface Configuracion {
  readonly politica: Politica;
  /** Si las tareas de la misma prioridad se turnan en cada tic. Solo cuenta en la expropiativa. */
  readonly turnos: boolean;
  /** Milisegundos entre dos tics. */
  readonly tic: number;
  readonly tareas: readonly TareaPedida[];
}

export type EstadoDeTarea = 'en-ejecucion' | 'lista' | 'bloqueada' | 'suspendida';

export interface TareaViva extends TareaPedida {
  readonly estado: EstadoDeTarea;
  /** Desde cuándo está en ese estado. */
  readonly desde: number;
  /** Los momentos en que le tocó trabajar y todavía no ha acabado de hacerlo, del más antiguo al último. */
  readonly vencidas: readonly number[];
  /** Milisegundos que le faltan al trabajo más antiguo; `null` si no se acaba nunca. */
  readonly queda: number | null;
  /** Si ese trabajo ya ha tenido el procesador alguna vez. */
  readonly empezada: boolean;
  /** Cuándo le vuelve a tocar; `null` si no se bloquea nunca. */
  readonly despierta: number | null;
  /** En qué reparto cogió el procesador por última vez; 0 si nunca. */
  readonly turno: number;
  readonly hechas: number;
  readonly corrido: number;
  /** Lo más que ha esperado un trabajo suyo desde que le tocaba hasta que empezó. */
  readonly peorEspera: number;
}

/** Un rato seguido con el procesador, haciendo el mismo trabajo. */
export interface Tramo {
  readonly tarea: number;
  readonly desde: number;
  readonly hasta: number;
  /** En qué reparto cogió el procesador: dos tramos seguidos de una tarea pueden ser dos trabajos. */
  readonly reparto: number;
  /** Cuándo le tocaba hacer ese trabajo. */
  readonly tocaba: number;
  /** Por qué soltó el procesador, si fue cosa suya. `null` si sigue o si se lo quitaron. */
  readonly fin: 'acaba' | 'apartada' | null;
}

/** Un rato seguido en la lista, con trabajo por hacer y sin el procesador. */
export interface Espera {
  readonly tarea: number;
  readonly desde: number;
  readonly hasta: number;
}

export interface Estado {
  readonly politica: Politica;
  readonly turnos: boolean;
  readonly tic: number;
  readonly ahora: number;
  readonly tareas: readonly TareaViva[];
  /** Quién tiene el procesador; `null` si nadie. */
  readonly actual: number | null;
  /** El último que lo tuvo. */
  readonly ultima: number | null;
  /** El tic ha dicho que le toca a otra de la misma prioridad. */
  readonly turnoAcabado: boolean;
  readonly repartos: number;
  readonly cambios: number;
  readonly ocioso: number;
  readonly diario: readonly Tramo[];
  readonly esperas: readonly Espera[];
}

export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'avisar' | 'suspender' | 'reanudar'; readonly tarea: number };

export interface Quien {
  readonly tarea: number;
  readonly nombre: string;
}

export type Suceso =
  | {
      readonly tipo: 'entra';
      readonly politica: Politica;
      readonly quien: Quien;
      /** A quién se lo quita, si alguien lo tenía. */
      readonly deja: Quien | null;
      /** Si entra porque a la otra, igual de urgente, se le ha acabado el turno. */
      readonly turno: boolean;
      /** Cuánto hacía que le tocaba, si es la primera vez que corre para este trabajo. */
      readonly espera: number | null;
    }
  | { readonly tipo: 'corre'; readonly quien: Quien; readonly desde: number; readonly hasta: number }
  | { readonly tipo: 'descansa'; readonly desde: number; readonly hasta: number }
  | { readonly tipo: 'acaba'; readonly quien: Quien; readonly ahora: number; readonly atrasadas: number }
  | { readonly tipo: 'despierta' | 'le-toca' | 'se-acumula'; readonly quien: Quien; readonly ahora: number }
  | { readonly tipo: 'fin-de-turno'; readonly quien: Quien; readonly ahora: number }
  | {
      readonly tipo: 'tic';
      readonly ahora: number;
      readonly sigue: Quien;
      readonly espera: readonly Quien[];
      readonly motivo: 'menos-urgentes' | 'sin-turnos' | 'cooperativo';
    }
  | { readonly tipo: 'suspendida' | 'reanudada'; readonly quien: Quien }
  | { readonly tipo: 'ya-suspendida' | 'no-estaba-suspendida' | 'no-oye'; readonly quien: Quien }
  | { readonly tipo: 'no-existe' | 'sin-planificador' | 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const entero = (valor: number, minimo: number): number =>
  Number.isFinite(valor) ? Math.max(minimo, Math.trunc(valor)) : minimo;

export function iniciar({ politica, turnos, tic, tareas }: Configuracion): Estado {
  return {
    politica,
    turnos,
    tic: entero(tic, 1),
    ahora: 0,
    tareas: tareas.map(({ nombre, prioridad, ritmo: pedido }): TareaViva => {
      const ritmo =
        pedido === null ? null : { periodo: entero(pedido.periodo, 1), trabajo: entero(pedido.trabajo, 1) };
      return {
        nombre,
        prioridad: entero(prioridad, 0),
        ritmo,
        estado: 'lista',
        desde: 0,
        vencidas: [0],
        queda: ritmo?.trabajo ?? null,
        empezada: false,
        despierta: ritmo?.periodo ?? null,
        turno: 0,
        hechas: 0,
        corrido: 0,
        peorEspera: 0,
      };
    }),
    actual: null,
    ultima: null,
    turnoAcabado: false,
    repartos: 0,
    cambios: 0,
    ocioso: 0,
    diario: [],
    esperas: [],
  };
}

const siguienteMultiplo = (cada: number, despuesDe: number): number =>
  (Math.floor(despuesDe / cada) + 1) * cada;

/** Cuándo se entera el planificador: en el primer tic. Un superbucle mira el reloj en cada vuelta. */
const seEntera = ({ politica, tic }: Estado, momento: number): number =>
  politica === 'superbucle' ? momento : Math.ceil(momento / tic) * tic;

const enTurnoDeBucle = ({ tareas, ultima }: Estado): number | null => {
  const desde = ultima === null ? 0 : ultima + 1;
  const vuelta = tareas.map((_, i) => (desde + i) % tareas.length);
  return vuelta.find((i) => tareas[i]?.estado === 'lista') ?? null;
};

/** De las más urgentes que pueden correr, la que hace más tiempo que no coge el procesador. */
function masUrgente({ tareas, actual, turnoAcabado }: Estado): number | null {
  const candidatas = tareas.flatMap((tarea, i) =>
    tarea.estado === 'lista' || i === actual ? [{ tarea, i }] : [],
  );
  const urgencia = Math.max(...candidatas.map(({ tarea }) => tarea.prioridad));
  const iguales = candidatas.filter(({ tarea }) => tarea.prioridad === urgencia);
  const sigue = iguales.some(({ i }) => i === actual) ? actual : null;
  if (sigue !== null && !turnoAcabado) return sigue;
  const otras = iguales.filter(({ i }) => i !== actual);
  return otras.sort((una, otra) => una.tarea.turno - otra.tarea.turno)[0]?.i ?? sigue;
}

/** A quién le toca ahora mismo. Si no es quien tiene el procesador, hay que cambiar. */
export function elegida(estado: Estado): number | null {
  if (estado.politica !== 'expropiativa' && estado.actual !== null) return estado.actual;
  return estado.politica === 'superbucle' ? enTurnoDeBucle(estado) : masUrgente(estado);
}

const cambiarTarea = (
  tareas: readonly TareaViva[],
  cual: number | null,
  con: (tarea: TareaViva) => Partial<TareaViva>,
): readonly TareaViva[] => tareas.map((tarea, i) => (i === cual ? { ...tarea, ...con(tarea) } : tarea));

const quien = (estado: Estado, tarea: number): Quien => ({
  tarea,
  nombre: estado.tareas[tarea]?.nombre ?? '',
});

/** Le da el procesador a otra. */
function repartir(estado: Estado, nueva: number, tarea: TareaViva): Paso {
  const { actual, ahora, turnoAcabado } = estado;
  const espera = tarea.empezada ? null : ahora - (tarea.vencidas[0] ?? ahora);
  const repartos = estado.repartos + 1;
  const sinActual = cambiarTarea(estado.tareas, actual, () => ({ estado: 'lista', desde: ahora }));
  return {
    estado: {
      ...estado,
      tareas: cambiarTarea(sinActual, nueva, ({ peorEspera }) => ({
        estado: 'en-ejecucion',
        desde: ahora,
        empezada: true,
        turno: repartos,
        peorEspera: Math.max(peorEspera, espera ?? 0),
      })),
      actual: nueva,
      ultima: nueva,
      turnoAcabado: false,
      repartos,
      cambios: estado.cambios + (nueva === estado.ultima ? 0 : 1),
    },
    sucesos: [
      {
        tipo: 'entra',
        politica: estado.politica,
        quien: quien(estado, nueva),
        deja: actual === null ? null : quien(estado, actual),
        turno: turnoAcabado && actual !== null && estado.tareas[actual]?.prioridad === tarea.prioridad,
        espera,
      },
    ],
  };
}

const esperando = ({ tareas }: Estado): readonly number[] =>
  tareas.flatMap(({ estado }, i) => (estado === 'lista' ? [i] : []));

/** El próximo momento en que puede cambiar algo; `null` si ya no va a cambiar nada. */
export function proximo(estado: Estado): number | null {
  const { tareas, actual, ahora, politica, tic } = estado;
  const queda = actual === null ? null : (tareas[actual]?.queda ?? null);
  const momentos = tareas.flatMap(({ estado: como, despierta }) =>
    como === 'suspendida' || despierta === null ? [] : [seEntera(estado, despierta)],
  );
  if (queda !== null) momentos.push(ahora + queda);
  if (politica !== 'superbucle' && actual !== null && esperando(estado).length > 0) {
    momentos.push(siguienteMultiplo(tic, ahora));
  }
  return momentos.length === 0 ? null : Math.min(...momentos);
}

/** Alarga la espera de las que están en la lista, o la abre si acaban de llegar. */
function esperar({ esperas, tareas }: Estado, desde: number, hasta: number): readonly Espera[] {
  const quietas = (tarea: number): boolean => tareas[tarea]?.estado === 'lista';
  const sigue = (espera: Espera): boolean => espera.hasta === desde && quietas(espera.tarea);
  const siguen = new Set(esperas.filter(sigue).map(({ tarea }) => tarea));
  return [
    ...esperas.map((espera) => (sigue(espera) ? { ...espera, hasta } : espera)),
    ...tareas.flatMap((_, tarea) => (quietas(tarea) && !siguen.has(tarea) ? [{ tarea, desde, hasta }] : [])),
  ];
}

/** Pasa el tiempo hasta `hasta`, y se lo apunta quien corre. */
function correr(anterior: Estado, hasta: number): Paso {
  const { ahora: desde, actual, diario } = anterior;
  const estado = { ...anterior, esperas: esperar(anterior, desde, hasta) };
  if (actual === null) {
    return {
      estado: { ...estado, ahora: hasta, ocioso: estado.ocioso + hasta - desde },
      sucesos: [{ tipo: 'descansa', desde, hasta }],
    };
  }
  const ultimo = diario.at(-1);
  const sigue = ultimo?.reparto === estado.repartos;
  const tramo: Tramo = {
    tarea: actual,
    desde: sigue ? ultimo.desde : desde,
    hasta,
    reparto: estado.repartos,
    tocaba: estado.tareas[actual]?.vencidas[0] ?? desde,
    fin: null,
  };
  return {
    estado: {
      ...estado,
      ahora: hasta,
      tareas: cambiarTarea(estado.tareas, actual, ({ corrido, queda }) => ({
        corrido: corrido + hasta - desde,
        queda: queda === null ? null : queda - (hasta - desde),
      })),
      diario: [...(sigue ? diario.slice(0, -1) : diario), tramo],
    },
    sucesos: [{ tipo: 'corre', quien: quien(estado, actual), desde, hasta }],
  };
}

/** Apunta por qué ha soltado el procesador la que lo tenía, si ha llegado a correr. */
const soltar = ({ diario, repartos }: Estado, fin: Tramo['fin']): readonly Tramo[] =>
  diario.map((tramo) => (tramo.reparto === repartos ? { ...tramo, fin } : tramo));

/** El trabajo que se acaba de quedar en cero sale de la cuenta, y la tarea se duerme o va a por el siguiente. */
function acabar({ estado, sucesos }: Paso): Paso {
  const { actual, ahora } = estado;
  const tarea = actual === null ? undefined : estado.tareas[actual];
  if (actual === null || tarea?.queda !== 0) return { estado, sucesos };
  const vencidas = tarea.vencidas.slice(1);
  const tareas = cambiarTarea(estado.tareas, actual, ({ hechas, ritmo }) => ({
    estado: vencidas.length === 0 ? 'bloqueada' : 'lista',
    desde: ahora,
    vencidas,
    queda: ritmo?.trabajo ?? null,
    empezada: false,
    hechas: hechas + 1,
  }));
  return {
    estado: { ...estado, tareas, actual: null, diario: soltar(estado, 'acaba') },
    sucesos: [...sucesos, { tipo: 'acaba', quien: quien(estado, actual), ahora, atrasadas: vencidas.length }],
  };
}

const alDespertar = ({ politica }: Estado, dormia: boolean): 'despierta' | 'le-toca' | 'se-acumula' => {
  if (!dormia) return 'se-acumula';
  return politica === 'superbucle' ? 'le-toca' : 'despierta';
};

/** Todos los momentos en que le tocaba a una tarea y de los que el planificador ya se ha enterado. */
function leTocaba(estado: Estado, { ritmo, despierta }: TareaViva): readonly number[] {
  if (ritmo === null || despierta === null) return [];
  const momentos: number[] = [];
  for (let momento = despierta; seEntera(estado, momento) <= estado.ahora; momento += ritmo.periodo) {
    momentos.push(momento);
  }
  return momentos;
}

function despertar(paso: Paso): Paso {
  const { estado } = paso;
  const sucesos: Suceso[] = [...paso.sucesos];
  const tareas = estado.tareas.map((tarea, i): TareaViva => {
    if (tarea.estado === 'suspendida') return tarea;
    const momentos = leTocaba(estado, tarea);
    const ultimo = momentos.at(-1);
    if (ultimo === undefined || tarea.ritmo === null) return tarea;
    const dormia = tarea.estado === 'bloqueada';
    sucesos.push({
      tipo: alDespertar(estado, dormia),
      quien: quien(estado, i),
      ahora: estado.ahora,
    });
    return {
      ...tarea,
      estado: dormia ? 'lista' : tarea.estado,
      desde: dormia ? estado.ahora : tarea.desde,
      vencidas: [...tarea.vencidas, ...momentos],
      despierta: ultimo + tarea.ritmo.periodo,
    };
  });
  return { estado: { ...estado, tareas }, sucesos };
}

/** El tic solo se nota si alguien espera el procesador que otro tiene. */
function pasarElTic({ estado, sucesos }: Paso, listasAntes: readonly number[]): Paso {
  const { politica, ahora, tic, actual, tareas, turnos } = estado;
  const espera = listasAntes.filter((i) => i !== actual);
  if (politica === 'superbucle' || actual === null || ahora % tic !== 0 || espera.length === 0) {
    return { estado, sucesos };
  }
  const urgencia = tareas[actual]?.prioridad ?? 0;
  const hayIguales = esperando(estado).some((i) => tareas[i]?.prioridad === urgencia);
  if (politica === 'expropiativa' && turnos && hayIguales) {
    return {
      estado: { ...estado, turnoAcabado: true },
      sucesos: [...sucesos, { tipo: 'fin-de-turno', quien: quien(estado, actual), ahora }],
    };
  }
  // Si acaba de despertar otra más urgente, lo que cuenta es que va a entrar.
  if (elegida(estado) !== actual) return { estado, sucesos };
  const motivo = politica === 'cooperativa' ? 'cooperativo' : hayIguales ? 'sin-turnos' : 'menos-urgentes';
  return {
    estado,
    sucesos: [
      ...sucesos,
      {
        tipo: 'tic',
        ahora,
        sigue: quien(estado, actual),
        espera: espera.map((i) => quien(estado, i)),
        motivo,
      },
    ],
  };
}

function seguir(estado: Estado): Paso {
  const nueva = elegida(estado);
  const tarea = nueva === null ? undefined : estado.tareas[nueva];
  if (nueva !== null && tarea !== undefined && nueva !== estado.actual) return repartir(estado, nueva, tarea);
  const hasta = proximo(estado);
  if (hasta === null) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  return pasarElTic(despertar(acabar(correr(estado, hasta))), esperando(estado));
}

const con = (
  estado: Estado,
  cual: number,
  cambio: (tarea: TareaViva) => Partial<TareaViva>,
  suceso: Suceso,
  resto: Partial<Estado> = {},
): Paso => ({
  estado: { ...estado, ...resto, tareas: cambiarTarea(estado.tareas, cual, cambio) },
  sucesos: [suceso],
});

function avisar(estado: Estado, cual: number, tarea: TareaViva): Paso {
  const este = quien(estado, cual);
  const { ahora } = estado;
  if (tarea.estado === 'suspendida') return { estado, sucesos: [{ tipo: 'no-oye', quien: este }] };
  const dormia = tarea.estado === 'bloqueada';
  return con(
    estado,
    cual,
    () => ({
      estado: dormia ? 'lista' : tarea.estado,
      desde: dormia ? ahora : tarea.desde,
      vencidas: [...tarea.vencidas, ahora],
    }),
    { tipo: alDespertar(estado, dormia), quien: este, ahora },
  );
}

function suspender(estado: Estado, cual: number, tarea: TareaViva): Paso {
  const este = quien(estado, cual);
  if (tarea.estado === 'suspendida') return { estado, sucesos: [{ tipo: 'ya-suspendida', quien: este }] };
  const resto =
    estado.actual === cual ? { actual: null, turnoAcabado: false, diario: soltar(estado, 'apartada') } : {};
  return con(
    estado,
    cual,
    () => ({ estado: 'suspendida', desde: estado.ahora }),
    { tipo: 'suspendida', quien: este },
    resto,
  );
}

/** Vuelve a la lista aunque estuviera durmiendo cuando la apartaron. Lo que venció entretanto se ha perdido. */
function reanudar(estado: Estado, cual: number, tarea: TareaViva): Paso {
  const este = quien(estado, cual);
  if (tarea.estado !== 'suspendida') {
    return { estado, sucesos: [{ tipo: 'no-estaba-suspendida', quien: este }] };
  }
  const { ritmo } = tarea;
  return con(
    estado,
    cual,
    () => ({
      estado: 'lista',
      desde: estado.ahora,
      vencidas: tarea.vencidas.length === 0 ? [estado.ahora] : tarea.vencidas,
      despierta: ritmo === null ? null : siguienteMultiplo(ritmo.periodo, estado.ahora),
    }),
    { tipo: 'reanudada', quien: este },
  );
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'seguir') return seguir(estado);
  const tarea = estado.tareas[accion.tarea];
  if (tarea === undefined) return { estado, sucesos: [{ tipo: 'no-existe' }] };
  if (accion.tipo === 'avisar') return avisar(estado, accion.tarea, tarea);
  if (estado.politica === 'superbucle') return { estado, sucesos: [{ tipo: 'sin-planificador' }] };
  return accion.tipo === 'suspender'
    ? suspender(estado, accion.tarea, tarea)
    : reanudar(estado, accion.tarea, tarea);
}

export function siguiente(estado: Estado): Accion | null {
  const nueva = elegida(estado);
  if (nueva !== estado.actual) return { tipo: 'seguir' };
  return proximo(estado) === null ? null : { tipo: 'seguir' };
}
