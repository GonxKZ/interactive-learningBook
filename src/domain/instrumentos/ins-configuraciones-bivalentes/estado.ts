/** Una partida contra el protocolo: quien reparte los mensajes elige a quién oye cada máquina, de una en una. */
import { acaba, caben, desempateDe, MAQUINAS, maneras, propone, terna, trasLaRonda } from './ronda.ts';
import type { Acaba, Bit, Foto, Maquina, Oye, Terna } from './ronda.ts';

/** Lo que hace la red si nadie elige: buscar que siga la duda, como `adversario.py`, o entregarlo todo a tiempo. */
export type Red = 'adversaria' | 'buena';

export interface Configuracion {
  readonly valores: Terna<Bit>;
  readonly muerta: Maquina | null;
  readonly red: Red;
  readonly puedeMorir: boolean;
}

/** A quién oye cada una en media ronda. `null` si todavía no se ha elegido. */
export type Reparto = Terna<Oye | null>;

export interface Ronda {
  /** Cómo estaban al empezar. */
  readonly foto: Foto;
  readonly primera: Reparto;
  readonly segunda: Reparto;
}

export interface Estado extends Ronda {
  readonly numero: number;
  readonly pasadas: readonly Ronda[];
  readonly red: Red;
  readonly puedeMorir: boolean;
}

export type Accion =
  | { readonly tipo: 'oye'; readonly maquina: Maquina; readonly a: Oye }
  | { readonly tipo: 'muere'; readonly maquina: Maquina };

export type Suceso =
  | {
      readonly tipo: 'propone';
      /** La ronda en la que ya se hizo lo mismo estando igual, si la hay. */
      readonly como: number | null;
      readonly maquina: Maquina;
      readonly a: Oye;
      readonly oido: readonly Bit[];
      readonly que: Bit | null;
    }
  | {
      readonly tipo: 'acaba';
      readonly como: number | null;
      readonly maquina: Maquina;
      readonly a: Oye;
      readonly propuestas: number;
      readonly valor: Bit;
      readonly decide: boolean;
    }
  | { readonly tipo: 'muere'; readonly maquina: Maquina }
  /** Hasta ahora se podía acabar decidiendo este, y ya no. */
  | { readonly tipo: 'ya-no-cabe'; readonly bit: Bit }
  | { readonly tipo: 'no-procede' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const POR_ELEGIR: Reparto = [null, null, null];

export const iniciar = ({ valores, muerta, red, puedeMorir }: Configuracion): Estado => ({
  foto: { valores, decidido: [null, null, null], desempate: desempateDe(1), muerta },
  primera: POR_ELEGIR,
  segunda: POR_ELEGIR,
  numero: 1,
  pasadas: [],
  red,
  puedeMorir,
});

/* — Lo que se sabe de la ronda ————————————————————————————————————————————————————— */

export const estaViva = ({ foto }: Pick<Estado, 'foto'>, maquina: Maquina): boolean =>
  maquina !== foto.muerta;
const lasVivas = (estado: Pick<Estado, 'foto'>): readonly Maquina[] =>
  MAQUINAS.filter((maquina) => estaViva(estado, maquina));

/** Lo que propone una máquina, o `undefined` si no ha oído a nadie todavía. */
export function loQuePropone({ foto, primera }: Ronda, maquina: Maquina): Bit | null | undefined {
  const oye = primera[maquina];
  return oye === null ? undefined : propone(oye.map((otra) => foto.valores[otra]));
}

/** Cómo acaba la ronda una máquina, o `undefined` si le falta la segunda mitad. */
export function comoAcaba(ronda: Ronda, maquina: Maquina): Acaba | undefined {
  const oye = ronda.segunda[maquina];
  if (oye === null) return undefined;
  return acaba(
    oye.map((otra) => loQuePropone(ronda, otra) ?? null),
    ronda.foto.desempate,
  );
}

/** Lo que ha decidido, en esta ronda o en otra. */
export const loDecidido = (ronda: Ronda, maquina: Maquina): Bit | null => {
  const ahora = comoAcaba(ronda, maquina);
  return ronda.foto.decidido[maquina] ?? (ahora?.decide === true ? ahora.valor : null);
};

type Mitad = 'primera' | 'segunda';
interface Falta {
  readonly mitad: Mitad;
  readonly maquina: Maquina;
}
/** La media ronda en la que están, y a quién le falta elegir. `null` si la ronda ya está entera. */
function loQueFalta(ronda: Ronda): Falta | null {
  for (const mitad of ['primera', 'segunda'] as const)
    for (const maquina of lasVivas(ronda)) if (ronda[mitad][maquina] === null) return { mitad, maquina };
  return null;
}

const completa = (reparto: Reparto): Terna<Oye> => terna((maquina) => reparto[maquina] ?? []);
const fotoFinal = (ronda: Ronda): Foto =>
  trasLaRonda(ronda.foto, completa(ronda.primera), completa(ronda.segunda));

/** Cuando la ronda está entera, empieza la siguiente. */
function alDia(estado: Estado): Estado {
  if (loQueFalta(estado) !== null) return estado;
  const { foto, primera, segunda, pasadas, numero } = estado;
  return {
    ...estado,
    foto: fotoFinal(estado),
    primera: POR_ELEGIR,
    segunda: POR_ELEGIR,
    numero: numero + 1,
    pasadas: [...pasadas, { foto, primera, segunda }],
  };
}

const sinEmpezar = ({ primera, segunda }: Ronda): boolean =>
  [...primera, ...segunda].every((oye) => oye === null);

/* — Lo que todavía cabe ————————————————————————————————————————————————————————————— */

const conOido = <R extends Ronda>(ronda: R, mitad: Mitad, maquina: Maquina, a: Oye): R => ({
  ...ronda,
  [mitad]: terna((otra) => (otra === maquina ? a : ronda[mitad][otra])),
});

interface Alcance {
  /** Las decisiones a las que se puede llegar. */
  readonly caben: readonly Bit[];
  /** Si queda alguna manera de acabar la ronda sin que decida nadie y con las dos decisiones posibles. */
  readonly dura: boolean;
}

const alcances = new Map<string, Alcance>();

/** Mira todas las maneras de acabar la ronda en la que están. Se guarda, porque se pregunta en cada paso. */
function alcanceDe(ronda: Ronda): Alcance {
  const { foto, primera, segunda } = ronda;
  const clave = JSON.stringify([foto, primera, segunda]);
  const sabido = alcances.get(clave);
  if (sabido !== undefined) return sabido;
  const falta = loQueFalta(ronda);
  const alcance = falta === null ? alAcabar(fotoFinal(ronda)) : juntar(ronda, falta);
  alcances.set(clave, alcance);
  return alcance;
}

function alAcabar(foto: Foto): Alcance {
  const cabe = caben(foto);
  return { caben: cabe, dura: cabe.length === 2 && foto.decidido.every((uno) => uno === null) };
}

function juntar(ronda: Ronda, { mitad, maquina }: Falta): Alcance {
  const cada = maneras(maquina, ronda.foto.muerta).map((a) => alcanceDe(conOido(ronda, mitad, maquina, a)));
  return {
    caben: ([0, 1] as const).filter((bit) => cada.some((uno) => uno.caben.includes(bit))),
    dura: cada.some(({ dura }) => dura),
  };
}

/** Las decisiones a las que se puede llegar desde aquí, con cualquier retraso y aunque se muera una. */
export const loQueCabe = (ronda: Ronda): readonly Bit[] =>
  sinEmpezar(ronda) ? caben(ronda.foto) : alcanceDe(ronda).caben;

/* — Lo que puede ocurrir ———————————————————————————————————————————————————————————— */

const hanAcabado = (estado: Estado): boolean =>
  loQueFalta(estado) === null && lasVivas(estado).every((maquina) => loDecidido(estado, maquina) !== null);

export function alternativas(estado: Estado): readonly Accion[] {
  if (hanAcabado(estado)) return [];
  const siguiente = alDia(estado);
  const falta = loQueFalta(siguiente);
  if (falta === null) return [];
  const { maquina } = falta;
  const { muerta } = siguiente.foto;
  const mueren = siguiente.puedeMorir && muerta === null && sinEmpezar(siguiente) ? MAQUINAS : [];
  return [
    ...maneras(maquina, muerta).map((a): Accion => ({ tipo: 'oye', maquina, a })),
    ...mueren.map((una): Accion => ({ tipo: 'muere', maquina: una })),
  ];
}

const mismas = (unas: Oye, otras: Oye): boolean => unas.join() === otras.join();

/** Si con eso queda alguna manera de acabar la ronda sin que decida nadie y con las dos decisiones posibles. */
export function dejaLaDuda(estado: Estado, a: Oye): boolean {
  const actual = alDia(estado);
  const falta = loQueFalta(actual);
  return falta !== null && alcanceDe(conOido(actual, falta.mitad, falta.maquina, a)).dura;
}

/** La última ronda que empezó igual que esta, con los mismos valores y el mismo desempate. */
export function laQueFueIgual(estado: Estado): { readonly numero: number; readonly ronda: Ronda } | null {
  const { pasadas, foto } = alDia(estado);
  const clave = JSON.stringify(foto);
  const cual = pasadas.findLastIndex((ronda) => JSON.stringify(ronda.foto) === clave);
  const ronda = pasadas[cual];
  return ronda === undefined ? null : { numero: cual + 1, ronda };
}

/**
 * La adversaria coge lo primero que deja la puerta abierta a las dos decisiones. La buena entrega todo a tiempo. Pero si ya
 * han estado igual, repite lo de esa vez, y así quien lee no tiene que elegir lo mismo en cada ronda.
 */
export function siguiente(estado: Estado): Accion | null {
  if (hanAcabado(estado)) return null;
  const actual = alDia(estado);
  const falta = loQueFalta(actual);
  if (falta === null) return null;
  const { mitad, maquina } = falta;
  const pueden = maneras(maquina, actual.foto.muerta);
  const todas = pueden.at(-1) ?? [];
  if (actual.red === 'adversaria') {
    const mala = pueden.find((a) => dejaLaDuda(actual, a));
    return { tipo: 'oye', maquina, a: mala ?? todas };
  }
  const entonces = laQueFueIgual(actual)?.ronda[mitad][maquina] ?? null;
  const sigue = entonces === null ? undefined : pueden.find((a) => mismas(a, entonces));
  return { tipo: 'oye', maquina, a: sigue ?? todas };
}

function oir(estado: Estado, mitad: Mitad, maquina: Maquina, a: Oye): Paso {
  const nuevo = conOido(estado, mitad, maquina, a);
  const igual = laQueFueIgual(estado);
  const como = igual !== null && mismas(igual.ronda[mitad][maquina] ?? [], a) ? igual.numero : null;
  if (mitad === 'primera')
    return {
      estado: nuevo,
      sucesos: [
        {
          tipo: 'propone',
          como,
          maquina,
          a,
          oido: a.map((otra) => estado.foto.valores[otra]),
          que: loQuePropone(nuevo, maquina) ?? null,
        },
      ],
    };
  const { valor, decide } = comoAcaba(nuevo, maquina) ?? { valor: estado.foto.desempate, decide: false };
  const propuestas = a.filter((otra) => (loQuePropone(nuevo, otra) ?? null) !== null).length;
  return { estado: nuevo, sucesos: [{ tipo: 'acaba', como, maquina, a, propuestas, valor, decide }] };
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(antes: Estado, accion: Accion): Paso {
  const noProcede: Paso = { estado: antes, sucesos: [{ tipo: 'no-procede' }] };
  if (hanAcabado(antes)) return noProcede;
  const estado = alDia(antes);
  const { maquina } = accion;
  if (!estaViva(estado, maquina)) return noProcede;
  const cabian = loQueCabe(antes);
  const contar = (paso: Paso): Paso => {
    const quedan = loQueCabe(paso.estado);
    const fuera = cabian.filter((bit) => !quedan.includes(bit));
    return {
      estado: paso.estado,
      sucesos: [...paso.sucesos, ...fuera.map((bit): Suceso => ({ tipo: 'ya-no-cabe', bit }))],
    };
  };
  if (accion.tipo === 'muere') {
    if (!estado.puedeMorir || estado.foto.muerta !== null || !sinEmpezar(estado)) return noProcede;
    return contar({
      estado: { ...estado, foto: { ...estado.foto, muerta: maquina } },
      sucesos: [{ tipo: 'muere', maquina }],
    });
  }
  const falta = loQueFalta(estado);
  const a = maneras(maquina, estado.foto.muerta).find((una) => mismas(una, accion.a));
  if (falta === null || a === undefined || estado[falta.mitad][maquina] !== null) return noProcede;
  return contar(oir(estado, falta.mitad, maquina, a));
}

/** Medias rondas enteras que han pasado. */
export function mitadesHechas(estado: Estado): number {
  const falta = loQueFalta(estado);
  const deEsta = falta === null ? 2 : falta.mitad === 'segunda' ? 1 : 0;
  return 2 * (estado.numero - 1) + deEsta;
}

/** A quién le falta elegir, y en qué media ronda. */
export const aQuienLeToca = (estado: Estado): Falta | null =>
  hanAcabado(estado) ? null : loQueFalta(estado);

/** La ronda con solo sus primeras `cuantas` elecciones, en el orden en que se hacen. */
const conSolo = (ronda: Ronda, cuantas: number): Ronda => {
  const vivas = lasVivas(ronda);
  const deja = (reparto: Reparto, primeras: number): Reparto =>
    terna((maquina) => (vivas.indexOf(maquina) < primeras ? reparto[maquina] : null));
  return {
    foto: ronda.foto,
    primera: deja(ronda.primera, cuantas),
    segunda: deja(ronda.segunda, cuantas - vivas.length),
  };
};

const elegidas = ({ primera, segunda }: Ronda): number =>
  [...primera, ...segunda].filter((oye) => oye !== null).length;

export interface Camino {
  /** Las rondas que van, con la parte que ya se ha hecho de la última. */
  readonly ahora: number;
  /** En qué punto dejó de caber cada decisión, o `null` si todavía cabe. */
  readonly cierra: readonly [number | null, number | null];
}

/** Por dónde van las dos decisiones. Una que deja de caber no vuelve. */
export function elCamino(estado: Estado): Camino {
  const rondas: readonly Ronda[] = [...estado.pasadas, estado];
  const cierra = (bit: Bit): number | null => {
    for (const [van, ronda] of rondas.entries()) {
      const deUna = 2 * lasVivas(ronda).length;
      for (let hechas = 0; hechas <= elegidas(ronda); hechas += 1)
        if (!loQueCabe(conSolo(ronda, hechas)).includes(bit)) return van + hechas / deUna;
    }
    return null;
  };
  return {
    ahora: estado.pasadas.length + elegidas(estado) / (2 * lasVivas(estado).length),
    cierra: [cierra(0), cierra(1)],
  };
}
