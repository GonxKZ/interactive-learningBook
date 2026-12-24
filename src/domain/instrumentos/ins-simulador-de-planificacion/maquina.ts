/**
 * Un procesador y varios trabajos. En cada paso el planificador elige a uno, que corre hasta que pasa algo: acaba, se
 * pone a esperar, se le termina el turno o llega otro que podría pasar delante. El tiempo va en milisegundos.
 */
import { crearAzar, tirarEntero } from '../../azar/azar.ts';
import type { Azar } from '../../azar/azar.ts';

export type Politica = 'fifo' | 'sjf' | 'stcf' | 'turnos' | 'mlfq' | 'loteria' | 'pasos' | 'a-mano';

export interface Encargo {
  readonly nombre: string;
  readonly llega: number;
  /** Procesador que necesita en total. */
  readonly dura: number;
  /** Si espera al disco, cuánto corre entre una espera y la siguiente, y lo que dura cada espera. */
  readonly disco?: { readonly cada: number; readonly tarda: number };
  readonly billetes?: number;
}

export interface Configuracion {
  readonly politica: Politica;
  readonly encargos: readonly Encargo[];
  readonly cuanto: number;
  /** Lo que se tarda en pasar de un trabajo a otro. */
  readonly cambio: number;
  /** El que espera al disco no suelta el procesador. */
  readonly retiene: boolean;
  /** Tiempo que puede correr un trabajo en una cola antes de bajar. */
  readonly cupo: number;
  /** El cupo se perdona al que suelta el procesador antes de agotarlo. */
  readonly olvida: boolean;
  /** Cada cuánto suben todos a la cola de arriba. */
  readonly impulso: number | null;
  readonly semilla: number;
}

export type Situacion = 'por-llegar' | 'listo' | 'esperando' | 'acabado';

export interface Trabajo {
  readonly nombre: string;
  readonly llega: number;
  readonly dura: number;
  readonly disco: { readonly cada: number; readonly tarda: number } | null;
  readonly billetes: number;
  readonly situacion: Situacion;
  /** Cuándo estará listo, si todavía no lo está. */
  readonly vuelve: number;
  /** Su sitio en la cola: el número más bajo va primero. */
  readonly puesto: number;
  readonly hecho: number;
  /** Lo que ha corrido desde la última espera, en este turno y en esta cola. */
  readonly deRafaga: number;
  readonly deTurno: number;
  readonly deCupo: number;
  readonly nivel: number;
  readonly recuento: number;
  readonly empezo: number | null;
  readonly acabo: number | null;
}

/** Lo que vio el planificador al elegir. Los candidatos van en el orden de la cola. */
export interface Eleccion {
  readonly cuando: number;
  /** La cola en la que estaba el elegido. */
  readonly nivel: number;
  /** Cada uno con lo que mira la política: lo que dura, lo que le queda, su cola, sus billetes o su recuento. */
  readonly candidatos: readonly { readonly nombre: string; readonly medida: number }[];
}

export interface Tramo {
  readonly clase: 'corre' | 'cambia' | 'retiene' | 'parado';
  readonly quien: string | null;
  readonly desde: number;
  readonly hasta: number;
  /** En los que corre alguien, por qué fue él. Hay más de una si se volvió a mirar y siguió el mismo. */
  readonly elecciones?: readonly Eleccion[];
}

export interface Estado {
  readonly reglas: Omit<Configuracion, 'encargos' | 'semilla'>;
  readonly ahora: number;
  readonly trabajos: readonly Trabajo[];
  readonly tramos: readonly Tramo[];
  /** Quién tuvo el procesador por última vez. */
  readonly ultimo: string | null;
  readonly proximoPuesto: number;
  readonly proximoImpulso: number;
  /** Cuándo han subido todos. No es en los múltiplos justos: quien corre o el disco pueden hacer que se retrase. */
  readonly impulsos: readonly number[];
  readonly azar: Azar;
}

export interface Accion {
  /** `null` deja el procesador parado hasta que llegue alguien. */
  readonly elige: string | null;
}

export type Motivo = 'acaba' | 'espera' | 'retiene' | 'turno' | 'baja' | 'mira';

export type Suceso =
  | {
      readonly tipo: 'corre';
      readonly quien: string;
      readonly desde: number;
      readonly hasta: number;
      readonly cambio: number;
      readonly motivo: Motivo;
      /** Lo que tarda el disco, o la cola a la que baja. */
      readonly cuanto: number;
    }
  | { readonly tipo: 'parado'; readonly desde: number; readonly hasta: number }
  | { readonly tipo: 'llega' | 'vuelve'; readonly quien: string; readonly cuando: number }
  | { readonly tipo: 'impulso'; readonly cuando: number; readonly suben: readonly string[] }
  | { readonly tipo: 'no-le-toca'; readonly quien: string | null; readonly leToca: string | null };

export const COLAS = 3;
export const COLA_ALTA = COLAS - 1;
/** Lo que se divide entre los billetes para saber cuánto sube el recuento en cada turno. */
export const ZANCADA = 10_000;

const entero = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Math.trunc(valor) || 0));

export function iniciar({ encargos, semilla, ...reglas }: Configuracion): Estado {
  const trabajos = encargos.slice(0, 6).map((encargo, lugar): Trabajo => {
    const llega = entero(encargo.llega, 0, 10_000);
    return {
      nombre: encargo.nombre,
      llega,
      dura: entero(encargo.dura, 1, 10_000),
      disco:
        encargo.disco === undefined
          ? null
          : { cada: entero(encargo.disco.cada, 1, 10_000), tarda: entero(encargo.disco.tarda, 1, 10_000) },
      billetes: entero(encargo.billetes ?? 100, 1, ZANCADA),
      situacion: 'por-llegar',
      vuelve: llega,
      puesto: lugar,
      hecho: 0,
      deRafaga: 0,
      deTurno: 0,
      deCupo: 0,
      nivel: COLA_ALTA,
      recuento: 0,
      empezo: null,
      acabo: null,
    };
  });
  const cuanto = entero(reglas.cuanto, 1, 10_000);
  const impulso = reglas.impulso === null ? null : entero(reglas.impulso, 1, 10_000);
  const vacio: Estado = {
    reglas: {
      ...reglas,
      cuanto,
      cambio: entero(reglas.cambio, 0, 1000),
      cupo: entero(reglas.cupo, 1, 10_000),
      impulso,
    },
    ahora: 0,
    trabajos,
    tramos: [],
    ultimo: null,
    proximoPuesto: trabajos.length,
    proximoImpulso: impulso ?? Infinity,
    impulsos: [],
    azar: crearAzar(semilla),
  };
  return recibir(vacio).estado;
}

export const listos = ({ trabajos }: Estado): readonly Trabajo[] =>
  trabajos.filter(({ situacion }) => situacion === 'listo');

/** Lo que le queda por correr de un tirón: hasta la próxima espera o hasta el final. */
export const leQueda = ({ dura, hecho, disco, deRafaga }: Trabajo): number =>
  Math.min(dura - hecho, disco === null ? Infinity : disco.cada - deRafaga);

export const deTiron = ({ dura, disco }: Trabajo): number => Math.min(dura, disco?.cada ?? Infinity);

/** El primero según una medida. En caso de empate, el que va antes en la cola. */
const elMenor = (candidatos: readonly Trabajo[], medida: (trabajo: Trabajo) => number): Trabajo | undefined =>
  candidatos.reduce<Trabajo | undefined>((mejor, otro) => {
    if (mejor === undefined) return otro;
    const diferencia = medida(otro) - medida(mejor);
    return diferencia < 0 || (diferencia === 0 && otro.puesto < mejor.puesto) ? otro : mejor;
  }, undefined);

/** En lo que se fija cada política para comparar a dos. Las que van por orden no miran nada más que la cola. */
const MIRA: Readonly<Record<Politica, (trabajo: Trabajo) => number>> = {
  fifo: () => 0,
  turnos: () => 0,
  'a-mano': () => 0,
  sjf: deTiron,
  stcf: leQueda,
  mlfq: ({ nivel }) => nivel,
  pasos: ({ recuento }) => recuento,
  loteria: ({ billetes }) => billetes,
};

/** Los que podrían correr ahora, en el orden de la cola y con lo que mira la política. */
export const candidatosDe = (estado: Estado): Eleccion['candidatos'] =>
  [...listos(estado)]
    .sort((uno, otro) => uno.puesto - otro.puesto)
    .map((trabajo) => ({ nombre: trabajo.nombre, medida: MIRA[estado.reglas.politica](trabajo) }));

/** Saca un billete. El que lo tenga corre, y el azar queda listo para el siguiente sorteo. */
function sortear(
  candidatos: readonly Trabajo[],
  azar: Azar,
): { readonly gana?: Trabajo; readonly azar: Azar } {
  const total = candidatos.reduce((suma, { billetes }) => suma + billetes, 0);
  if (total === 0) return { azar };
  const { valor, azar: despues } = tirarEntero(azar, 0, total - 1);
  let hasta = 0;
  const gana = candidatos.find(({ billetes }) => {
    hasta += billetes;
    return valor < hasta;
  });
  return gana === undefined ? { azar: despues } : { gana, azar: despues };
}

/** A quién le toca según la política. En «a mano», al primero de la cola. */
export function leToca(estado: Estado): Trabajo | undefined {
  const candidatos = listos(estado);
  switch (estado.reglas.politica) {
    case 'fifo':
    case 'turnos':
    case 'a-mano':
      return elMenor(candidatos, () => 0);
    case 'sjf':
      return elMenor(candidatos, deTiron);
    case 'stcf':
      return elMenor(candidatos, leQueda);
    case 'mlfq':
      return elMenor(candidatos, ({ nivel }) => -nivel);
    case 'pasos':
      return elMenor(candidatos, ({ recuento }) => recuento);
    case 'loteria':
      return sortear(candidatos, estado.azar).gana;
  }
}

/** Mete en la cola a los que han llegado o han vuelto del disco, por orden, y sube a todos si toca impulso. */
function recibir(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const sucesos: Suceso[] = [];
  let { proximoPuesto } = estado;
  const minimo = Math.min(...listos(estado).map(({ recuento }) => recuento));
  const nuevos = estado.trabajos
    .filter(
      ({ situacion, vuelve }) =>
        (situacion === 'por-llegar' || situacion === 'esperando') && vuelve <= estado.ahora,
    )
    .sort((uno, otro) => uno.vuelve - otro.vuelve || uno.puesto - otro.puesto);
  const puestos = new Map<string, number>();
  for (const { nombre, situacion, vuelve } of nuevos) {
    puestos.set(nombre, proximoPuesto);
    proximoPuesto += 1;
    if (vuelve > 0)
      sucesos.push({
        tipo: situacion === 'por-llegar' ? 'llega' : 'vuelve',
        quien: nombre,
        cuando: vuelve,
      });
  }
  let trabajos = estado.trabajos.map((trabajo): Trabajo => {
    const puesto = puestos.get(trabajo.nombre);
    if (puesto === undefined) return trabajo;
    // Quien llega de nuevas empieza a contar donde van los demás. Con un cero, tendría el procesador para él solo.
    const recuento = Math.max(trabajo.recuento, Number.isFinite(minimo) ? minimo : 0);
    return { ...trabajo, situacion: 'listo', puesto, recuento };
  });
  let { proximoImpulso, impulsos } = estado;
  if (estado.reglas.politica === 'mlfq' && estado.reglas.impulso !== null && estado.ahora >= proximoImpulso) {
    const suben = trabajos.filter(({ situacion, nivel }) => situacion === 'listo' && nivel < COLA_ALTA);
    trabajos = trabajos.map((trabajo) => ({ ...trabajo, nivel: COLA_ALTA, deCupo: 0 }));
    sucesos.push({ tipo: 'impulso', cuando: estado.ahora, suben: suben.map(({ nombre }) => nombre) });
    impulsos = [...impulsos, estado.ahora];
    while (proximoImpulso <= estado.ahora) proximoImpulso += estado.reglas.impulso;
  }
  return { estado: { ...estado, trabajos, proximoPuesto, proximoImpulso, impulsos }, sucesos };
}

/** Cuándo llegará o volverá el siguiente. */
const proximaLlegada = ({ trabajos }: Estado): number =>
  Math.min(
    ...trabajos
      .filter(({ situacion }) => situacion === 'por-llegar' || situacion === 'esperando')
      .map(({ vuelve }) => vuelve),
  );

export const REPARTEN_POR_TURNOS: ReadonlySet<Politica> = new Set(['turnos', 'mlfq', 'loteria', 'pasos']);
/** Las que vuelven a decidir en cuanto llega alguien. */
const MIRAN_AL_LLEGAR: ReadonlySet<Politica> = new Set(['stcf', 'mlfq', 'a-mano']);

/** Cuánto va a correr el elegido antes de que haya que volver a elegir. */
function cuantoCorre(estado: Estado, trabajo: Trabajo): number {
  const { politica, cuanto, cupo } = estado.reglas;
  return Math.min(
    leQueda(trabajo),
    REPARTEN_POR_TURNOS.has(politica) ? cuanto - trabajo.deTurno : Infinity,
    politica === 'mlfq' ? cupo - trabajo.deCupo : Infinity,
    MIRAN_AL_LLEGAR.has(politica) ? proximaLlegada(estado) - estado.ahora : Infinity,
    politica === 'mlfq' ? estado.proximoImpulso - estado.ahora : Infinity,
  );
}

const anotar = (tramos: readonly Tramo[], nuevo: Tramo): readonly Tramo[] => {
  if (nuevo.hasta <= nuevo.desde) return tramos;
  const anterior = tramos.at(-1);
  if (anterior?.quien !== nuevo.quien || anterior.clase !== nuevo.clase) return [...tramos, nuevo];
  const { elecciones: suyas = [] } = anterior;
  // Si nadie más quería correr y sigue en la misma cola, no hubo nada que decidir.
  const otras = (nuevo.elecciones ?? []).filter(
    ({ candidatos, nivel }) => candidatos.length > 1 || nivel !== suyas.at(-1)?.nivel,
  );
  const elecciones = [...suyas, ...otras];
  return [
    ...tramos.slice(0, -1),
    { ...anterior, hasta: nuevo.hasta, ...(elecciones.length === 0 ? {} : { elecciones }) },
  ];
};

const cambiar = (estado: Estado, nombre: string, cambio: (trabajo: Trabajo) => Trabajo): Estado => ({
  ...estado,
  trabajos: estado.trabajos.map((trabajo) => (trabajo.nombre === nombre ? cambio(trabajo) : trabajo)),
});

/** En qué queda el elegido cuando ha corrido lo suyo. */
function alParar(
  { reglas, ahora, proximoPuesto }: Estado,
  trabajo: Trabajo,
): { readonly trabajo: Trabajo; readonly motivo: Motivo; readonly cuanto: number } {
  const { politica, cuanto, cupo, olvida, retiene } = reglas;
  const alFinal = { deTurno: 0, puesto: proximoPuesto };
  if (trabajo.hecho === trabajo.dura)
    return { trabajo: { ...trabajo, situacion: 'acabado', acabo: ahora }, motivo: 'acaba', cuanto: 0 };
  if (trabajo.disco?.cada === trabajo.deRafaga) {
    const { tarda } = trabajo.disco;
    const despues = { ...trabajo, deRafaga: 0, deTurno: 0 };
    if (retiene) return { trabajo: despues, motivo: 'retiene', cuanto: tarda };
    const bajaAntes = politica === 'mlfq' && !olvida && trabajo.deCupo >= cupo;
    return {
      trabajo: {
        ...despues,
        situacion: 'esperando',
        vuelve: ahora + tarda,
        nivel: bajaAntes ? Math.max(0, trabajo.nivel - 1) : trabajo.nivel,
        deCupo: olvida || bajaAntes ? 0 : trabajo.deCupo,
      },
      motivo: 'espera',
      cuanto: tarda,
    };
  }
  if (politica === 'mlfq' && trabajo.deCupo >= cupo) {
    const nivel = Math.max(0, trabajo.nivel - 1);
    return {
      trabajo: { ...trabajo, ...alFinal, nivel, deCupo: 0 },
      motivo: nivel === trabajo.nivel ? 'turno' : 'baja',
      cuanto: nivel,
    };
  }
  if (REPARTEN_POR_TURNOS.has(politica) && trabajo.deTurno >= cuanto)
    return { trabajo: { ...trabajo, ...alFinal }, motivo: 'turno', cuanto: 0 };
  return { trabajo, motivo: 'mira', cuanto: 0 };
}

function correr(estado: Estado, elegido: Trabajo): { estado: Estado; sucesos: readonly Suceso[] } {
  const { nombre } = elegido;
  const { reglas } = estado;
  const cambio = estado.ultimo === null || estado.ultimo === nombre ? 0 : reglas.cambio;
  const azar = reglas.politica === 'loteria' ? sortear(listos(estado), estado.azar).azar : estado.azar;
  const desde = estado.ahora + cambio;
  const ms = Math.max(1, cuantoCorre({ ...estado, ahora: desde }, elegido));
  const hasta = desde + ms;
  const corrido: Trabajo = {
    ...elegido,
    empezo: elegido.empezo ?? desde,
    hecho: elegido.hecho + ms,
    deRafaga: elegido.deRafaga + ms,
    deTurno: elegido.deTurno + ms,
    deCupo: elegido.deCupo + ms,
    recuento: elegido.recuento + ((ZANCADA / elegido.billetes) * ms) / reglas.cuanto,
  };
  const eleccion: Eleccion = {
    cuando: estado.ahora,
    nivel: elegido.nivel,
    candidatos: candidatosDe(estado),
  };
  const tramos = [
    { clase: 'cambia', quien: null, desde: estado.ahora, hasta: desde },
    { clase: 'corre', quien: nombre, desde, hasta, elecciones: [eleccion] },
  ] satisfies readonly Tramo[];
  const alAcabar: Estado = {
    ...cambiar(estado, nombre, () => corrido),
    azar,
    ahora: hasta,
    ultimo: nombre,
    tramos: tramos.reduce(anotar, estado.tramos),
  };
  // Los que han llegado mientras tanto se ponen en la cola antes que él.
  const recibido = recibir(alAcabar);
  const parado = recibido.estado.trabajos.find((trabajo) => trabajo.nombre === nombre) ?? corrido;
  const { trabajo, motivo, cuanto } = alParar(recibido.estado, parado);
  const seguido: Estado = {
    ...cambiar(recibido.estado, nombre, () => trabajo),
    proximoPuesto: recibido.estado.proximoPuesto + 1,
  };
  const corre: Suceso = { tipo: 'corre', quien: nombre, desde, hasta, cambio, motivo, cuanto };
  if (motivo !== 'retiene') return { estado: seguido, sucesos: [corre, ...recibido.sucesos] };
  const vuelve = hasta + cuanto;
  const despues = recibir({
    ...seguido,
    ahora: vuelve,
    tramos: anotar(seguido.tramos, { clase: 'retiene', quien: nombre, desde: hasta, hasta: vuelve }),
  });
  return { estado: despues.estado, sucesos: [corre, ...recibido.sucesos, ...despues.sucesos] };
}

export function siguiente(estado: Estado): Accion | null {
  const elegido = leToca(estado);
  if (elegido !== undefined) return { elige: elegido.nombre };
  return Number.isFinite(proximaLlegada(estado)) ? { elige: null } : null;
}

export function alternativas(estado: Estado): readonly Accion[] {
  const porDefecto = siguiente(estado);
  if (porDefecto === null) return [];
  if (estado.reglas.politica !== 'a-mano' || porDefecto.elige === null) return [porDefecto];
  return listos(estado).map(({ nombre }) => ({ elige: nombre }));
}

export function avanzar(
  estado: Estado,
  { elige }: Accion,
): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  if (!alternativas(estado).some((posible) => posible.elige === elige))
    return {
      estado,
      sucesos: [{ tipo: 'no-le-toca', quien: elige, leToca: leToca(estado)?.nombre ?? null }],
    };
  const elegido = listos(estado).find(({ nombre }) => nombre === elige);
  if (elegido !== undefined) return correr(estado, elegido);
  const hasta = proximaLlegada(estado);
  const parado = recibir({
    ...estado,
    ahora: hasta,
    tramos: anotar(estado.tramos, { clase: 'parado', quien: null, desde: estado.ahora, hasta }),
  });
  return {
    estado: parado.estado,
    sucesos: [{ tipo: 'parado', desde: estado.ahora, hasta }, ...parado.sucesos],
  };
}

/** Desde que llega hasta que acaba. */
export const retorno = ({ llega, acabo }: Trabajo): number | null => (acabo === null ? null : acabo - llega);
/** Desde que llega hasta que corre por primera vez. */
export const respuesta = ({ llega, empezo }: Trabajo): number | null =>
  empezo === null ? null : empezo - llega;

export function media(
  { trabajos }: Estado,
  medida: (trabajo: Trabajo) => number | null,
): { readonly valor: number; readonly de: number } | null {
  const valores = trabajos.map(medida).filter((valor) => valor !== null);
  if (valores.length === 0) return null;
  return { valor: valores.reduce((suma, valor) => suma + valor, 0) / valores.length, de: valores.length };
}

/** El rato más largo que un trabajo ha estado sin correr después de llegar y antes de acabar. */
export function mayorAusencia({ tramos, ahora }: Estado, { nombre, llega, acabo }: Trabajo): number {
  let desde = llega;
  let mayor = 0;
  for (const tramo of tramos) {
    if (tramo.quien !== nombre) continue;
    mayor = Math.max(mayor, tramo.desde - desde);
    desde = tramo.hasta;
  }
  return Math.max(mayor, (acabo ?? ahora) - desde);
}
