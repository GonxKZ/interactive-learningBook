/**
 * Paxos para decidir un solo valor, con tres aceptadores y uno o dos proponentes. Se puede quitar una regla para ver qué se
 * rompe.
 *
 * Quien reparte los mensajes es la red. El aceptador contesta en cuanto le llega algo, y el proponente reacciona en cuanto le
 * contestan: propone al tener más de la mitad de las promesas, y si alguien le dice que ya hay un número más alto lo deja y
 * vuelve a preguntar con otro mayor. Los mensajes de los intentos que se han dejado siguen en camino y pueden llegar.
 *
 * Fuentes: Lamport (2001), *Paxos Made Simple*, §2.2 (las dos fases), §2.4 (el duelo) y §2.5 (los números), y el programa del
 * capítulo, `ejemplos/paxos/una-decision`.
 */

export const MAQUINAS = ['a', 'b', 'c'] as const;
export type Maquina = (typeof MAQUINAS)[number];
/** Más de la mitad de tres. */
export const MAYORIA = 2;

export const PROPONENTES = ['ana', 'bea'] as const;
export type Proponente = (typeof PROPONENTES)[number];
export type Valor = 'rojo' | 'azul';
export const QUIERE: Readonly<Record<Proponente, Valor>> = { ana: 'rojo', bea: 'azul' };
/** Las veces que pregunta cada uno, como mucho. */
export const VUELTAS = 5;

/** La regla que se quita, con lo que pasa sin ella. Son las del capítulo. */
export const QUITADAS = [
  'ninguna',
  'no-prepara',
  'propone-lo-suyo',
  'acepta-siempre',
  'al-aceptar-no-promete',
  'olvida',
] as const;
export type Quitada = (typeof QUITADAS)[number];

export interface Propuesta {
  readonly numero: number;
  readonly valor: Valor;
}

/** Lo que tiene que recordar un aceptador. */
export interface Aceptador {
  /** Con un número menor no acepta nada. */
  readonly prometido: number;
  /** La última que ha aceptado. */
  readonly aceptada: Propuesta | null;
}

/** Cómo va un mensaje: sin mandar, en camino, o lo que han contestado. */
export type Mensaje = 'sin-mandar' | 'en-camino' | 'si' | 'no';

export interface Intento {
  readonly numero: number;
  readonly quien: Proponente;
  /** Lo que propone, o `null` si todavía está preguntando. */
  readonly propone: Valor | null;
  /** De qué intento ha copiado el valor, si no es el que quería. */
  readonly copiaDe: number | null;
  /** Le han dicho que hay un número más alto, y ha empezado otro. */
  readonly dejado: boolean;
  readonly prepara: Readonly<Record<Maquina, Mensaje>>;
  readonly acepta: Readonly<Record<Maquina, Mensaje>>;
  /** Lo que le han contado los que han prometido, en el orden en que han contestado. */
  readonly promesas: readonly (Propuesta | null)[];
}

export interface Grupo {
  readonly quitada: Quitada;
  readonly maquinas: Readonly<Record<Maquina, Aceptador>>;
  /** Del número más bajo al más alto. */
  readonly intentos: readonly Intento[];
}

const VACIO: Aceptador = { prometido: 0, aceptada: null };
const aTodas = (mensaje: Mensaje): Readonly<Record<Maquina, Mensaje>> => ({
  a: mensaje,
  b: mensaje,
  c: mensaje,
});

/** Un intento nuevo. Si no se prepara, propone directamente lo suyo. */
const nuevoIntento = (quitada: Quitada, quien: Proponente, numero: number): Intento => {
  const pregunta = quitada !== 'no-prepara';
  return {
    numero,
    quien,
    propone: pregunta ? null : QUIERE[quien],
    copiaDe: null,
    dejado: false,
    prepara: aTodas(pregunta ? 'en-camino' : 'sin-mandar'),
    acepta: aTodas(pregunta ? 'sin-mandar' : 'en-camino'),
    promesas: [],
  };
};

/** Ana usa los impares y Bea, los pares: así no hay dos intentos con el mismo número. */
const primerNumero = (quien: Proponente): number => PROPONENTES.indexOf(quien) + 1;

export const empezar = (quitada: Quitada, proponentes: readonly Proponente[]): Grupo => ({
  quitada,
  maquinas: { a: VACIO, b: VACIO, c: VACIO },
  intentos: proponentes.map((quien) => nuevoIntento(quitada, quien, primerNumero(quien))),
});

export const intentoDe = ({ intentos }: Grupo, numero: number): Intento | undefined =>
  intentos.find((uno) => uno.numero === numero);

const cuantasDicenQueSi = ({ acepta }: Intento): number =>
  MAQUINAS.filter((maquina) => acepta[maquina] === 'si').length;
export const estaElegido = (intento: Intento): boolean => cuantasDicenQueSi(intento) >= MAYORIA;

/** Los valores que ha aceptado más de la mitad con un mismo número. Con todas las reglas no son nunca dos. */
export const elegidos = ({ intentos }: Grupo): readonly Valor[] => [
  ...new Set(
    intentos.flatMap((intento) =>
      estaElegido(intento) && intento.propone !== null ? [intento.propone] : [],
    ),
  ),
];

/** Lo que hay en camino para una máquina. Si están los dos, llega antes el último que ha salido. */
export function enCamino({ prepara, acepta }: Intento, maquina: Maquina): 'prepara' | 'acepta' | null {
  if (acepta[maquina] === 'en-camino') return 'acepta';
  return prepara[maquina] === 'en-camino' ? 'prepara' : null;
}

export interface Contestacion {
  readonly numero: number;
  readonly maquina: Maquina;
  readonly que: 'prepara' | 'acepta';
  readonly dice: 'si' | 'no';
  /** Lo que cuenta al prometer, si ha aceptado algo. */
  readonly cuenta: Propuesta | null;
  /** El número que tenía prometido cuando le ha llegado. */
  readonly prometido: number;
  /** Con esta respuesta el proponente ya tiene más de la mitad, y propone. */
  readonly propone: Valor | null;
  /** Por esta respuesta el proponente lo deja y vuelve a preguntar con este número. */
  readonly vuelveCon: number | null;
  /** Con esta respuesta queda elegido. */
  readonly elige: boolean;
}

/** Qué se propone con más de la mitad de las promesas delante. */
function quePropone(
  quitada: Quitada,
  quien: Proponente,
  promesas: readonly (Propuesta | null)[],
): { readonly valor: Valor; readonly copiaDe: number | null } {
  const aceptadas = promesas.filter((una) => una !== null);
  const [primera, ...demas] = aceptadas;
  if (primera === undefined || quitada === 'propone-lo-suyo') return { valor: QUIERE[quien], copiaDe: null };
  const masAlta = demas.reduce((mejor, una) => (una.numero > mejor.numero ? una : mejor), primera);
  return { valor: masAlta.valor, copiaDe: masAlta.numero };
}

const cambiar = (grupo: Grupo, intento: Intento): Grupo => ({
  ...grupo,
  intentos: grupo.intentos.map((uno) => (uno.numero === intento.numero ? intento : uno)),
});

/** El siguiente número de un proponente que pasa de todos los que ha visto, o `null` si ya no va a preguntar más. */
function siguienteNumero({ intentos }: Grupo, quien: Proponente, visto: number): number | null {
  if (intentos.filter((uno) => uno.quien === quien).length >= VUELTAS) return null;
  let numero = primerNumero(quien);
  while (numero <= visto || intentos.some((uno) => uno.numero === numero)) numero += PROPONENTES.length;
  return numero;
}

/** Entrega lo que haya en camino para una máquina. `null` si no hay nada. */
export function entregar(
  grupo: Grupo,
  numero: number,
  maquina: Maquina,
): { readonly grupo: Grupo; readonly contesta: Contestacion } | null {
  const intento = intentoDe(grupo, numero);
  const que = intento === undefined ? null : enCamino(intento, maquina);
  if (intento === undefined || que === null) return null;
  const { quitada } = grupo;
  const memoria = grupo.maquinas[maquina];
  const { prometido } = memoria;
  const diceQueSi =
    que === 'prepara' ? numero > prometido : numero >= prometido || quitada === 'acepta-siempre';
  const dice = diceQueSi ? 'si' : 'no';

  const despues: Aceptador = !diceQueSi
    ? memoria
    : que === 'prepara'
      ? { ...memoria, prometido: numero }
      : {
          prometido: quitada === 'al-aceptar-no-promete' ? prometido : Math.max(prometido, numero),
          aceptada: { numero, valor: intento.propone ?? QUIERE[intento.quien] },
        };
  const cuenta = que === 'prepara' && diceQueSi ? memoria.aceptada : null;
  const contestado: Intento = {
    ...intento,
    [que]: { ...intento[que], [maquina]: dice },
    ...(que === 'prepara' && diceQueSi && { promesas: [...intento.promesas, cuenta] }),
  };

  // Propone una sola vez, cuando le llega la promesa que hacía falta. Si ya lo había dejado, no hace nada.
  const propone =
    contestado.propone === null && !contestado.dejado && contestado.promesas.length === MAYORIA
      ? quePropone(quitada, intento.quien, contestado.promesas)
      : null;
  const hastaAqui: Intento =
    propone === null
      ? contestado
      : { ...contestado, propone: propone.valor, copiaDe: propone.copiaDe, acepta: aTodas('en-camino') };
  const conMemoria: Grupo = {
    ...cambiar(grupo, hastaAqui),
    maquinas: { ...grupo.maquinas, [maquina]: despues },
  };

  const loDeja = !diceQueSi && !hastaAqui.dejado && !estaElegido(hastaAqui);
  const vuelveCon = loDeja ? siguienteNumero(conMemoria, intento.quien, prometido) : null;
  const alFinal: Grupo = !loDeja
    ? conMemoria
    : {
        ...cambiar(conMemoria, { ...hastaAqui, dejado: true }),
        ...(vuelveCon !== null && {
          intentos: [
            ...cambiar(conMemoria, { ...hastaAqui, dejado: true }).intentos,
            nuevoIntento(quitada, intento.quien, vuelveCon),
          ].toSorted((uno, otro) => uno.numero - otro.numero),
        }),
      };
  return {
    grupo: alFinal,
    contesta: {
      numero,
      maquina,
      que,
      dice,
      cuenta,
      prometido,
      propone: propone?.valor ?? null,
      vuelveCon,
      elige: que === 'acepta' && diceQueSi && cuantasDicenQueSi(contestado) === MAYORIA,
    },
  };
}

/** Una máquina se apaga y vuelve. Lo que recuerda está en el disco, así que solo lo pierde si se quita esa regla. */
export const apagar = (grupo: Grupo, maquina: Maquina): Grupo =>
  grupo.quitada === 'olvida' ? { ...grupo, maquinas: { ...grupo.maquinas, [maquina]: VACIO } } : grupo;
