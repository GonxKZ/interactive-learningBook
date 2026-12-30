/**
 * Tres hilos suman uno a un contador que va por 5. En cada caja lo hacen de una manera, partida en los mismos pasos que en
 * `sin-cerrojos/garantias`. Aquí solo se dice quién da cada paso y quién se para, y lo demás se calcula.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export const HILOS = ['A', 'B', 'C'] as const;
export type Hilo = (typeof HILOS)[number];

/** Lo que comparten. El nombre es el de quien tiene el cerrojo o el turno, o el de quien ha avisado. */
interface Comun {
  readonly cuenta: number;
  readonly nombre: Hilo | null;
}

/** Lo de cada uno: por qué paso va, el número que ha leído y lo último que ha hecho. */
interface Suyo {
  readonly en: number;
  readonly visto: number;
  readonly dice: string;
}

interface Manera {
  readonly paso: (yo: Hilo, suyo: Suyo, comun: Comun) => { readonly suyo: Suyo; readonly comun: Comun };
  /** Lo que pone al lado del contador, según el nombre que haya. */
  readonly placa?: (nombre: Hilo | null) => string;
  /** Si el nombre es el de quien lo tiene cogido, y mientras tanto no puede pasar nadie más. */
  readonly seCoge?: true;
}

const va = (en: number, dice: string, visto = 0): Suyo => ({ en, visto, dice });
const lee = (en: number, { cuenta }: Comun): Suyo => va(en, `lee ${String(cuenta)}`, cuenta);
const unoMas = (comun: Comun): Comun => ({ ...comun, cuenta: comun.cuenta + 1 });

const CON_CERROJO: Manera = {
  placa: (nombre) => (nombre === null ? 'cerrojo' : `cerrojo ${nombre}`),
  seCoge: true,
  paso: (yo, { en }, comun) => {
    if (en === 1) return { suyo: va(2, 'suma'), comun: unoMas(comun) };
    if (en === 2) return { suyo: va(0, 'acaba'), comun: { ...comun, nombre: null } };
    return comun.nombre === null
      ? { suyo: va(1, 'coge'), comun: { ...comun, nombre: yo } }
      : { suyo: va(0, 'espera'), comun };
  },
};

/** Suma A y avisa. Los otros dos no pueden seguir hasta que haya avisado. */
const CON_AVISO: Manera = {
  placa: (nombre) => (nombre === null ? 'aviso no' : 'aviso sí'),
  paso: (yo, { en }, comun) => {
    if (yo !== 'A') return { suyo: comun.nombre === null ? va(0, 'espera') : lee(0, comun), comun };
    return en === 0
      ? { suyo: va(1, 'suma'), comun: unoMas(comun) }
      : { suyo: va(0, 'acaba'), comun: { ...comun, nombre: yo } };
  },
};

const CON_TURNO: Manera = {
  placa: (nombre) => (nombre === null ? 'turno' : `turno ${nombre}`),
  paso: (yo, { en, visto }, comun) => {
    if (en === 0) return { suyo: va(1, 'firma'), comun: { ...comun, nombre: yo } };
    if (en === 1) return { suyo: lee(2, comun), comun };
    return comun.nombre === yo
      ? { suyo: va(0, 'acaba'), comun: { cuenta: visto + 1, nombre: null } }
      : { suyo: va(0, 'falla'), comun };
  },
};

const CON_CAS: Manera = {
  paso: (_yo, { en, visto }, comun) => {
    if (en === 0) return { suyo: lee(1, comun), comun };
    return comun.cuenta === visto
      ? { suyo: va(0, 'acaba'), comun: unoMas(comun) }
      : { suyo: va(0, 'falla'), comun };
  },
};

const DE_UNA_VEZ: Manera = {
  paso: (_yo, _suyo, comun) => ({ suyo: va(0, 'acaba'), comun: unoMas(comun) }),
};

/** A apunta lo que quiere, y quien pasa por allí lo hace antes que lo suyo. */
const AYUDANDO: Manera = {
  paso: (yo, { en }, comun) => {
    if (yo === 'A') return { suyo: va(0, 'pide'), comun };
    return { suyo: en === 0 ? va(1, 'ayuda') : va(0, 'acaba'), comun: unoMas(comun) };
  },
};

/** Lo que se enciende: un hilo, el contador o la placa que tiene al lado. */
export type Luz = Hilo | 'cuenta' | 'placa';

export interface Caja {
  readonly cuenta: number;
  /** Lo que pone al lado del contador, si hay algo. */
  readonly placa: string | null;
  readonly loTiene: Hilo | null;
  readonly dicen: Readonly<Record<Hilo, string>>;
  /** Los hilos que se han parado. */
  readonly parados: string;
  readonly luces: readonly Luz[];
}

interface Guion {
  /** Quién da cada paso, en orden. */
  readonly pasos?: string;
  readonly parados?: string;
  readonly luces?: readonly Luz[];
}

const EMPIEZA = 5;

/** Cómo queda una caja después de esos pasos. */
function tras({ paso, placa, seCoge }: Manera, { pasos = '', parados = '', luces = [] }: Guion = {}): Caja {
  const suyos: Record<Hilo, Suyo> = { A: va(0, ''), B: va(0, ''), C: va(0, '') };
  let comun: Comun = { cuenta: EMPIEZA, nombre: null };
  for (const yo of Array.from(pasos).flatMap((letra) => HILOS.filter((hilo) => hilo === letra))) {
    const dado = paso(yo, suyos[yo], comun);
    suyos[yo] = dado.suyo;
    ({ comun } = dado);
  }
  const { cuenta, nombre } = comun;
  return {
    ...{ cuenta, parados, luces },
    placa: placa?.(nombre) ?? null,
    loTiene: seCoge === true ? nombre : null,
    dicen: { A: suyos.A.dice, B: suyos.B.dice, C: suyos.C.dice },
  };
}

type Cuatro = readonly [fuera: Caja, sinObstruccion: Caja, sinCerrojos: Caja, sinEsperas: Caja];

export interface Estado {
  /** De la caja de fuera a la de dentro. */
  readonly cajas: Cuatro;
}

/** Se para A. En la segunda se para también B, porque lo que promete es que acabe uno que se queda solo. */
const UNO_SE_PARA: Cuatro = [
  tras(CON_CERROJO, { pasos: 'ABC', parados: 'A', luces: ['placa', 'B', 'C'] }),
  tras(CON_TURNO, { pasos: 'AABBCCC', parados: 'AB', luces: ['cuenta', 'C'] }),
  tras(CON_CAS, { pasos: 'ACBBC', parados: 'A', luces: ['cuenta', 'B'] }),
  tras(DE_UNA_VEZ, { pasos: 'BC', parados: 'A', luces: ['cuenta', 'B', 'C'] }),
];

const NADIE_SE_PARA: Cuatro = [
  tras(CON_CERROJO, { pasos: 'ABCAAB', luces: ['cuenta', 'A'] }),
  tras(CON_TURNO, { pasos: 'AABBCCABAC', luces: ['placa', 'B', 'C'] }),
  tras(CON_CAS, { pasos: 'ABCBAC', luces: ['cuenta', 'B'] }),
  tras(DE_UNA_VEZ, { pasos: 'ABC', luces: ['cuenta', 'A', 'B', 'C'] }),
];

const aOscuras = (caja: Caja): Caja => ({ ...caja, luces: [] });
const lasCuatro = ([a, b, c, d]: Cuatro): Cuatro => [aOscuras(a), aOscuras(b), aOscuras(c), aOscuras(d)];

export const REPOSO: Estado = { cajas: lasCuatro(UNO_SE_PARA) };

/** En cada paso ocurre lo de una caja. Las que faltan por mirar están como al empezar. */
function deFueraADentro(acaban: Cuatro): readonly Estado[] {
  const [a, b, c, d] = acaban;
  const [w, x, y] = lasCuatro(acaban);
  const [turno, cas, unaVez] = [tras(CON_TURNO), tras(CON_CAS), tras(DE_UNA_VEZ)];
  return [
    { cajas: [a, turno, cas, unaVez] },
    { cajas: [w, b, cas, unaVez] },
    { cajas: [w, x, c, unaVez] },
    { cajas: [w, x, y, d] },
  ];
}

/** Lo que ocurre en una caja. En las otras tres sigue estando lo de siempre. */
const [FUERA, OBSTRUCCION, CERROJOS, ESPERAS] = REPOSO.cajas;
const enLaDeFuera = (caja: Caja): Estado => ({ cajas: [caja, OBSTRUCCION, CERROJOS, ESPERAS] });
const enSinObstruccion = (caja: Caja): Estado => ({ cajas: [FUERA, caja, CERROJOS, ESPERAS] });
const enSinCerrojos = (caja: Caja): Estado => ({ cajas: [FUERA, OBSTRUCCION, caja, ESPERAS] });
const enSinEsperas = (caja: Caja): Estado => ({ cajas: [FUERA, OBSTRUCCION, CERROJOS, caja] });

/** Cuando A ha apuntado lo que quiere y se ha parado, lo suyo lo acaba B. */
const loAcabaB = (caja: Caja): Caja => ({ ...caja, dicen: { ...caja.dicen, A: 'acaba' } });

export const estadoDelPaso = pasosDe<Estado>({
  'uno-se-para': deFueraADentro(UNO_SE_PARA),
  'nadie-se-para': deFueraADentro(NADIE_SE_PARA),
  'con-cerrojo': [
    tras(CON_CERROJO, { pasos: 'A', luces: ['placa', 'A'] }),
    tras(CON_CERROJO, { pasos: 'ABC', luces: ['B', 'C'] }),
    tras(CON_CERROJO, { pasos: 'ABCA', luces: ['cuenta', 'A'] }),
    tras(CON_CERROJO, { pasos: 'ABCAAB', luces: ['placa', 'B'] }),
  ].map(enLaDeFuera),
  'esperar-sin-cerrojo': [
    tras(CON_AVISO, { pasos: 'BC', luces: ['placa', 'B', 'C'] }),
    tras(CON_AVISO, { pasos: 'BCA', parados: 'A', luces: ['cuenta', 'A'] }),
    tras(CON_AVISO, { pasos: 'BCAABC', luces: ['placa', 'B', 'C'] }),
  ].map(enLaDeFuera),
  'se-paran-dos': [
    tras(CON_TURNO, { pasos: 'AA', parados: 'A', luces: ['placa', 'A'] }),
    tras(CON_TURNO, { pasos: 'AABB', parados: 'AB', luces: ['placa', 'B'] }),
    tras(CON_TURNO, { pasos: 'AABBCCC', parados: 'AB', luces: ['cuenta', 'C'] }),
  ].map(enSinObstruccion),
  'se-quitan-el-turno': [
    tras(CON_TURNO, { pasos: 'AA', luces: ['placa', 'A'] }),
    tras(CON_TURNO, { pasos: 'AAB', luces: ['placa', 'B'] }),
    tras(CON_TURNO, { pasos: 'AABA', luces: ['A'] }),
    tras(CON_TURNO, { pasos: 'AABAABB', luces: ['placa', 'B'] }),
    tras(CON_TURNO, { pasos: 'AABAABBAA', parados: 'B', luces: ['cuenta', 'A'] }),
  ].map(enSinObstruccion),
  'los-tres-leen-lo-mismo': [
    tras(CON_CAS, { pasos: 'ABC', luces: ['A', 'B', 'C'] }),
    tras(CON_CAS, { pasos: 'ABCB', luces: ['cuenta', 'B'] }),
    tras(CON_CAS, { pasos: 'ABCBAC', luces: ['A', 'C'] }),
    tras(CON_CAS, { pasos: 'ABCBACACA', luces: ['cuenta', 'A'] }),
  ].map(enSinCerrojos),
  'se-para-con-un-5': [
    tras(CON_CAS, { pasos: 'A', parados: 'A', luces: ['A'] }),
    tras(CON_CAS, { pasos: 'ABBCC', parados: 'A', luces: ['cuenta', 'B', 'C'] }),
    tras(CON_CAS, { pasos: 'ABBCCA', luces: ['A'] }),
    tras(CON_CAS, { pasos: 'ABBCCAAA', luces: ['cuenta', 'A'] }),
  ].map(enSinCerrojos),
  'uno-pierde-siempre': [
    tras(CON_CAS, { pasos: 'A', luces: ['A'] }),
    tras(CON_CAS, { pasos: 'ABB', luces: ['cuenta', 'B'] }),
    tras(CON_CAS, { pasos: 'ABBA', luces: ['A'] }),
    tras(CON_CAS, { pasos: 'ABBAACC', luces: ['cuenta', 'C'] }),
    tras(CON_CAS, { pasos: 'ABBAACCA', luces: ['A'] }),
  ].map(enSinCerrojos),
  'de-una-vez': [
    tras(DE_UNA_VEZ),
    tras(DE_UNA_VEZ, { pasos: 'A', luces: ['cuenta', 'A'] }),
    tras(DE_UNA_VEZ, { pasos: 'ABC', luces: ['cuenta', 'B', 'C'] }),
  ].map(enSinEsperas),
  'se-para-y-no-estorba': [
    tras(DE_UNA_VEZ, { parados: 'A', luces: ['A'] }),
    tras(DE_UNA_VEZ, { pasos: 'BC', parados: 'A', luces: ['cuenta', 'B', 'C'] }),
    tras(DE_UNA_VEZ, { pasos: 'BCA', luces: ['cuenta', 'A'] }),
  ].map(enSinEsperas),
  'se-ayudan': [
    tras(AYUDANDO, { pasos: 'A', parados: 'A', luces: ['A'] }),
    loAcabaB(tras(AYUDANDO, { pasos: 'AB', parados: 'A', luces: ['cuenta', 'A', 'B'] })),
    loAcabaB(tras(AYUDANDO, { pasos: 'ABB', parados: 'A', luces: ['cuenta', 'B'] })),
    loAcabaB(tras(AYUDANDO, { pasos: 'ABB', luces: ['A'] })),
  ].map(enSinEsperas),
  'vuelve-el-parado': [
    tras(CON_CERROJO, { pasos: 'ABC', parados: 'A', luces: ['placa', 'A'] }),
    tras(CON_CERROJO, { pasos: 'ABCAAB', luces: ['cuenta', 'A', 'B'] }),
    tras(CON_CERROJO, { pasos: 'ABCAABBBC', luces: ['cuenta', 'B', 'C'] }),
  ].map(enLaDeFuera),
}) satisfies EstadoDelPaso<Estado>;
