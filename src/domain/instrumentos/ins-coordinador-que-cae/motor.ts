/**
 * La confirmación en dos fases, con tres ciudades y un apagón. Madrid coordina y también participa. Los mensajes tardan
 * lo que la luz por una fibra, y escribir en un disco, un milisegundo. Cada paso es algo que llega o que se acaba de
 * escribir, y entre dos pasos el lector puede apagar Madrid, encenderla o hacer que las otras dos se pregunten.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export type Lugar = 'madrid' | 'bogota' | 'francfort';
/** Las que no coordinan. */
export type Otra = Exclude<Lugar, 'madrid'>;
export type Resultado = 'confirmada' | 'abortada';
/** `preparada` es estar en duda: ha prometido que podrá, y no sabe qué se decide. */
export type Situacion = 'trabajando' | 'preparada' | Resultado;

export interface Configuracion {
  /** En qué milisegundo se apaga Madrid si el lector no toca nada. */
  readonly apagon: number;
  readonly francfortPuede: boolean;
}

export interface Tramo {
  readonly desde: number;
  readonly como: Situacion | 'apagada';
}

interface Maquina {
  readonly situacion: Situacion;
  /** Si ha escrito en su disco que puede. */
  readonly siGuardado: boolean;
  /** Por dónde ha ido pasando, cada cosa hasta la siguiente. */
  readonly tramos: readonly Tramo[];
}

export interface Mensaje {
  readonly de: Lugar;
  readonly a: Lugar;
  readonly clase: 'pregunta' | 'si' | 'no' | 'aviso' | 'consulta';
  readonly sale: number;
  readonly llega: number;
  /** Ha llegado a una máquina apagada. */
  readonly perdido: boolean;
}

/** Algo que ya está en marcha: un mensaje de camino o una escritura en un disco. */
type EnMarcha =
  | { readonly tipo: 'empieza' }
  | { readonly tipo: 'pregunta' }
  | { readonly tipo: 'guarda-si' }
  | { readonly tipo: 'voto'; readonly de: Otra; readonly si: boolean }
  | { readonly tipo: 'guarda-decision'; readonly decision: Resultado }
  | { readonly tipo: 'aviso'; readonly decision: Resultado }
  | { readonly tipo: 'consulta'; readonly de: Otra; readonly sabe: Situacion };
export type Pendiente = EnMarcha & { readonly cuando: number; readonly donde: Lugar };

export interface Estado {
  readonly configuracion: Configuracion;
  /** En milisegundos desde que empieza. */
  readonly ahora: number;
  readonly encendida: boolean;
  readonly seApago: boolean;
  readonly preguntado: boolean;
  readonly maquinas: Readonly<Record<Lugar, Maquina>>;
  /** Los votos que ha recibido Madrid. Se pierden si se apaga. */
  readonly votos: Readonly<Partial<Record<Lugar, boolean>>>;
  readonly decision: Resultado | null;
  /** Lo que hay escrito en el disco de Madrid. */
  readonly enSuDisco: Resultado | null;
  readonly pendientes: readonly Pendiente[];
  readonly mensajes: readonly Mensaje[];
}

export interface Accion {
  readonly tipo: 'seguir' | 'apagar' | 'preguntar' | 'encender';
}

export type Suceso =
  | (Pendiente & {
      /** La situación en la que estaba quien lo recibe, y cuánto llevaba en ella. */
      readonly estaba: Situacion;
      readonly llevaba: number;
      readonly perdido: boolean;
      /** Los votos que faltan después de este paso. */
      readonly faltan: readonly Lugar[];
      readonly puede: boolean;
      /** Lo que Madrid ya tenía decidido, si lo recuerda. */
      readonly yaDecidido: Resultado | null;
    })
  | {
      readonly tipo: 'se-apaga';
      readonly enSuDisco: Resultado | null;
      /** Si las tres saben ya cómo ha acabado. */
      readonly seSabe: boolean;
    }
  | { readonly tipo: 'se-enciende'; readonly enSuDisco: Resultado | null }
  | { readonly tipo: 'se-preguntan'; readonly abortan: readonly Otra[] }
  | { readonly tipo: 'no-procede' };

export const LUGARES: readonly Lugar[] = ['bogota', 'madrid', 'francfort'];
const OTRAS: readonly Otra[] = ['francfort', 'bogota'];
const laOtra = (una: Otra): Otra => (una === 'bogota' ? 'francfort' : 'bogota');
/** Lo que tarda en estar a salvo lo que se escribe en un disco. */
const DISCO = 1;
const DESDE_MADRID: Readonly<Record<Otra, number>> = { bogota: 40, francfort: 7 };
const ENTRE_ELLAS = 45;
/** Lo que dura la historia si no se apaga nadie. */
export const DURA = 122;

export const esFinal = (situacion: Situacion): situacion is Resultado =>
  situacion === 'confirmada' || situacion === 'abortada';

function iniciar(configuracion: Configuracion): Estado {
  const maquina: Maquina = {
    situacion: 'trabajando',
    siGuardado: false,
    tramos: [{ desde: 0, como: 'trabajando' }],
  };
  return {
    configuracion,
    ahora: 0,
    encendida: true,
    seApago: false,
    preguntado: false,
    maquinas: { madrid: maquina, bogota: maquina, francfort: maquina },
    votos: {},
    decision: null,
    enSuDisco: null,
    pendientes: [{ tipo: 'empieza', cuando: 0, donde: 'madrid' }],
    mensajes: [],
  };
}

/* — Lo que se hace con el estado, de una en una ————————————————————————————————————— */

type Cambio = (estado: Estado) => Estado;
const todos =
  (...cambios: readonly Cambio[]): Cambio =>
  (estado) =>
    cambios.reduce((antes, cambio) => cambio(antes), estado);

/** Pone algo en marcha, en el orden en que va a ocurrir. */
const luego =
  (donde: Lugar, espera: number, que: EnMarcha): Cambio =>
  (estado) => ({
    ...estado,
    pendientes: [...estado.pendientes, { ...que, donde, cuando: estado.ahora + espera }].sort(
      (uno, otro) => uno.cuando - otro.cuando,
    ),
  });

const manda =
  (de: Lugar, a: Lugar, clase: Mensaje['clase'], que: EnMarcha): Cambio =>
  (estado) => {
    const tarda =
      de !== 'madrid' && a !== 'madrid' ? ENTRE_ELLAS : DESDE_MADRID[de === 'madrid' ? elegida(a) : de];
    const mensaje: Mensaje = {
      de,
      a,
      clase,
      sale: estado.ahora,
      llega: estado.ahora + tarda,
      perdido: false,
    };
    return luego(a, tarda, que)({ ...estado, mensajes: [...estado.mensajes, mensaje] });
  };
const elegida = (lugar: Lugar): Otra => (lugar === 'bogota' ? 'bogota' : 'francfort');

/** Una máquina pasa a estar de otra manera. */
const pasaA =
  (lugar: Lugar, como: Situacion | 'apagada'): Cambio =>
  (estado) => {
    const suya = estado.maquinas[lugar];
    const situacion = como === 'apagada' ? suya.situacion : como;
    const tramos = [...suya.tramos, { desde: estado.ahora, como }];
    return { ...estado, maquinas: { ...estado.maquinas, [lugar]: { ...suya, situacion, tramos } } };
  };

const guardaElSi =
  (lugar: Lugar): Cambio =>
  (estado) => {
    const suya = { ...estado.maquinas[lugar], siGuardado: true };
    return pasaA(lugar, 'preparada')({ ...estado, maquinas: { ...estado.maquinas, [lugar]: suya } });
  };

const decide =
  (decision: Resultado): Cambio =>
  (estado) =>
    luego('madrid', DISCO, { tipo: 'guarda-decision', decision })({ ...estado, decision });

/** Madrid apunta un voto y, si con él ya se sabe qué hacer, lo decide. */
const apunta =
  (de: Lugar, si: boolean): Cambio =>
  (estado) => {
    if (estado.decision !== null) return estado;
    const nuevo = { ...estado, votos: { ...estado.votos, [de]: si } };
    if (!si) return decide('abortada')(nuevo);
    return LUGARES.every((lugar) => nuevo.votos[lugar] === true) ? decide('confirmada')(nuevo) : nuevo;
  };

const avisa: (decision: Resultado) => Cambio = (decision) =>
  todos(...OTRAS.map((otra) => manda('madrid', otra, 'aviso', { tipo: 'aviso', decision })));

/* — Lo que pasa cuando llega cada cosa ——————————————————————————————————————————————— */

const puedeEn = (lugar: Lugar, { francfortPuede }: Configuracion): boolean =>
  lugar !== 'francfort' || francfortPuede;

function alLlegar(que: Pendiente, estado: Estado): Cambio {
  const { donde } = que;
  const { situacion } = estado.maquinas[donde];
  switch (que.tipo) {
    case 'empieza':
      return todos(
        ...OTRAS.map((otra) => manda('madrid', otra, 'pregunta', { tipo: 'pregunta' })),
        luego('madrid', DISCO, { tipo: 'guarda-si' }),
      );
    case 'pregunta':
      if (situacion !== 'trabajando') return (igual) => igual;
      return puedeEn(donde, estado.configuracion)
        ? luego(donde, DISCO, { tipo: 'guarda-si' })
        : todos(
            pasaA(donde, 'abortada'),
            manda(donde, 'madrid', 'no', { tipo: 'voto', de: elegida(donde), si: false }),
          );
    case 'guarda-si':
      if (donde === 'madrid') return todos(guardaElSi('madrid'), apunta('madrid', true));
      return situacion === 'trabajando'
        ? todos(
            guardaElSi(donde),
            manda(donde, 'madrid', 'si', { tipo: 'voto', de: elegida(donde), si: true }),
          )
        : (igual) => igual;
    case 'voto':
      return apunta(que.de, que.si);
    case 'guarda-decision':
      return todos(
        (antes) => ({ ...antes, enSuDisco: que.decision }),
        pasaA('madrid', que.decision),
        avisa(que.decision),
      );
    case 'aviso':
      return esFinal(situacion) ? (igual) => igual : pasaA(donde, que.decision);
    case 'consulta':
      return !esFinal(situacion) && esFinal(que.sabe) ? pasaA(donde, que.sabe) : (igual) => igual;
  }
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const [que, ...pendientes] = estado.pendientes;
  if (que === undefined) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const { cuando, donde } = que;
  const perdido = donde === 'madrid' && !estado.encendida;
  const antes = { ...estado, ahora: cuando, pendientes };
  const nuevo = perdido
    ? {
        ...antes,
        mensajes: estado.mensajes.map((uno) =>
          uno.a === 'madrid' && uno.llega === cuando ? { ...uno, perdido } : uno,
        ),
      }
    : alLlegar(que, estado)(antes);
  const { situacion, tramos } = estado.maquinas[donde];
  return {
    estado: nuevo,
    sucesos: [
      {
        ...que,
        estaba: situacion,
        llevaba: cuando - (tramos.findLast(({ como }) => como === situacion)?.desde ?? 0),
        perdido,
        faltan: LUGARES.filter((lugar) => nuevo.votos[lugar] === undefined),
        puede: puedeEn(donde, estado.configuracion),
        yaDecidido: estado.decision,
      },
    ],
  };
}

/* — Lo que puede hacer el lector ————————————————————————————————————————————————————— */

const seSabe = ({ maquinas }: Estado, lugares: readonly Lugar[]): boolean =>
  lugares.every((lugar) => esFinal(maquinas[lugar].situacion));

/** Una vez, y mientras quede algo por pasar: aunque las tres ya lo sepan, el apagón que se ha pedido ocurre. */
function puedeApagarse(estado: Estado): boolean {
  const { encendida, seApago, mensajes, pendientes, ahora, configuracion } = estado;
  const faltaElSuyo = configuracion.apagon >= ahora && configuracion.apagon < DURA;
  return (
    encendida &&
    !seApago &&
    mensajes.length > 0 &&
    (pendientes.length > 0 || !seSabe(estado, LUGARES) || faltaElSuyo)
  );
}
const puedenPreguntarse = (estado: Estado): boolean =>
  !estado.encendida && !estado.preguntado && !seSabe(estado, OTRAS);

/** Se apaga en el milisegundo que se ha dicho o, si ya ha pasado, ahora. */
function apagar(estado: Estado): Transicion<Estado, Suceso> {
  if (!puedeApagarse(estado)) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const { ahora, configuracion, pendientes, enSuDisco } = estado;
  const tope = pendientes[0]?.cuando ?? configuracion.apagon;
  const cuando = Math.max(ahora, Math.min(configuracion.apagon, tope));
  const apagada = {
    ...estado,
    ahora: cuando,
    encendida: false,
    seApago: true,
    votos: {},
    decision: null,
    // Lo que estaba escribiendo se queda a medias.
    pendientes: pendientes.filter(({ donde, tipo }) => donde !== 'madrid' || !tipo.startsWith('guarda')),
  };
  return {
    estado: pasaA('madrid', 'apagada')(apagada),
    sucesos: [{ tipo: 'se-apaga', enSuDisco, seSabe: seSabe(estado, LUGARES) }],
  };
}

/** Cada una le cuenta a la otra lo que sabe. La que no había votado ya no vota, y la aborta. */
function preguntar(estado: Estado): Transicion<Estado, Suceso> {
  if (!puedenPreguntarse(estado)) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const abortan = OTRAS.filter((otra) => estado.maquinas[otra].situacion === 'trabajando');
  const decididas = todos(...abortan.map((otra) => pasaA(otra, 'abortada')))({ ...estado, preguntado: true });
  const cuentan = OTRAS.map((a) => {
    const de = laOtra(a);
    return manda(de, a, 'consulta', { tipo: 'consulta', de, sabe: decididas.maquinas[de].situacion });
  });
  return { estado: todos(...cuentan)(decididas), sucesos: [{ tipo: 'se-preguntan', abortan }] };
}

/** Al volver solo tiene lo que hay en el disco. Si no pone nada, no pudo decírselo a nadie, y aborta. */
function encender(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.encendida) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const { enSuDisco, maquinas } = estado;
  const suya = maquinas.madrid;
  const encendida = pasaA('madrid', suya.situacion)({ ...estado, encendida: true, decision: enSuDisco });
  return {
    estado: enSuDisco === null ? decide('abortada')(encendida) : avisa(enSuDisco)(encendida),
    sucesos: [{ tipo: 'se-enciende', enSuDisco }],
  };
}

function siguiente(estado: Estado): Accion | null {
  const { pendientes, configuracion, encendida } = estado;
  const [proxima] = pendientes;
  if (puedeApagarse(estado) && configuracion.apagon < (proxima?.cuando ?? Infinity))
    return { tipo: 'apagar' };
  if (proxima !== undefined) return { tipo: 'seguir' };
  if (puedenPreguntarse(estado)) return { tipo: 'preguntar' };
  return encendida ? null : { tipo: 'encender' };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'no hay una confirmada y otra abortada',
    seCumple: ({ maquinas }) => {
      const acabadas = LUGARES.map((lugar) => maquinas[lugar].situacion).filter(esFinal);
      return new Set(acabadas).size <= 1;
    },
  },
  {
    nombre: 'quien ha dicho que sí lo tiene en el disco',
    seCumple: ({ maquinas }) =>
      LUGARES.every((lugar) => maquinas[lugar].situacion !== 'preparada' || maquinas[lugar].siGuardado),
  },
  {
    nombre: 'nadie confirma sin que las tres hayan dicho que sí',
    seCumple: ({ maquinas }) =>
      LUGARES.every((lugar) => maquinas[lugar].situacion !== 'confirmada') ||
      LUGARES.every((lugar) => maquinas[lugar].siGuardado),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-coordinador-que-cae',
  iniciar,
  reducir: (estado, { tipo }) => {
    switch (tipo) {
      case 'seguir':
        return seguir(estado);
      case 'apagar':
        return apagar(estado);
      case 'preguntar':
        return preguntar(estado);
      case 'encender':
        return encender(estado);
    }
  },
  siguiente,
  alternativas: (estado) => [
    ...(estado.pendientes.length > 0 ? [{ tipo: 'seguir' } as const] : []),
    ...(puedeApagarse(estado) ? [{ tipo: 'apagar' } as const] : []),
    ...(puedenPreguntarse(estado) ? [{ tipo: 'preguntar' } as const] : []),
    ...(estado.encendida ? [] : [{ tipo: 'encender' } as const]),
  ],
  reloj: { momento: ({ ahora }) => ahora, describir: (momento) => `${String(momento)} ms` },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};

/** Cuándo acaba la historia si nadie la cambia. Con eso se elige la escala del dibujo. */
export function acabaEn(configuracion: Configuracion): number {
  let estado = iniciar(configuracion);
  for (let toca = siguiente(estado); toca !== null; toca = siguiente(estado))
    ({ estado } = motor.reducir(estado, toca));
  return estado.ahora;
}
