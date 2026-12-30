/**
 * Dos maneras de ejecutar un mismo programa.
 *
 * Qué resultado da cada instrucción lo dice la ISA, en `programas.ts`. Cuándo sale lo dice este planificador, que tiene
 * tres etapas: descifrar, calcular y apuntar. Los dos núcleos usan el mismo, con otros números y otras costumbres.
 */
import { BANDERAS, segunLaIsa } from './programas.ts';
import type { Programa, SegunLaIsa } from './programas.ts';

/** Las que hacen cuentas, las que calculan direcciones y la que comprueba los saltos. */
export type Unidad = 'alu' | 'agu' | 'saltos';

export interface Nucleo {
  /** Cuántas instrucciones pueden entrar en cada ciclo. */
  readonly ancho: number;
  /** Cuántas unidades hay de cada clase. Si de una no hay ninguna, su trabajo lo hacen las ALU. */
  readonly unidades: Readonly<Record<Unidad, number>>;
  /** Cuántas casillas tiene para guardar valores. Con 16, cada registro tiene la suya y no se mueve. */
  readonly casillas: number;
  /**
   * Empieza una instrucción cuando la anterior ha terminado de calcular, aunque no la necesite. Detrás de un salto,
   * espera a saber por dónde sigue.
   */
  readonly enOrden: boolean;
  /** Tiene las instrucciones que se añadieron después a la ISA. */
  readonly conoceLasNuevas: boolean;
}
export const SENCILLO: Nucleo = {
  ancho: 1,
  unidades: { alu: 1, agu: 0, saltos: 0 },
  casillas: 16,
  enOrden: true,
  conoceLasNuevas: false,
};
export const ZEN_4: Nucleo = {
  ancho: 4,
  unidades: { alu: 4, agu: 3, saltos: 1 },
  casillas: 224,
  enOrden: false,
  conoceLasNuevas: true,
};
/** El mismo, cuando las instrucciones ya estaban descifradas y salen de su caché. */
export const CON_CACHE: Nucleo = { ...ZEN_4, ancho: 6 };

/** Los ciclos que tarda un dato de la caché más cercana. Son los de Zen 4, y al sencillo se le ponen los mismos. */
const TRAER = 4;

/** Lo que cree el núcleo grande que hará un salto, antes de haberlo comprobado. */
export type Apuesta = 'salta' | 'sigue';

/** En qué ciclo hace una instrucción cada cosa. El primer ciclo es el 1. */
interface Ida {
  /** Cuál es del programa. La misma puede entrar dos veces, si la primera no valió. */
  readonly cual: number;
  readonly entra: number;
  readonly calcula: number;
  /** El ciclo en el que sale su resultado. El de una suma es el mismo en el que se calcula. */
  readonly lista: number;
  /** `null` si no la hace ninguna: es una copia, y al entrar se ha apuntado dónde está ya el número. */
  readonly unidad: Unidad | null;
  /** Cuál de las de su clase. */
  readonly puesto: number;
}
export interface Viaje extends Ida {
  /** Cuando cuenta para el programa. */
  readonly acaba: number | null;
  /** Cuando se deja, si no va a contar. */
  readonly seTira: number | null;
  /** Es la que no se puede hacer. Las demás que se tiran van detrás de ella o de un salto. */
  readonly falla: boolean;
}
export interface Corrida {
  readonly nucleo: Nucleo;
  readonly viajes: readonly Viaje[];
  /** Los registros que ve el programa, según cuántas instrucciones cuentan ya. */
  readonly registros: SegunLaIsa['registros'];
  /** El ciclo en el que termina, o en el que se para. */
  readonly final: number;
  readonly seHaParado: boolean;
}

interface Entrada {
  readonly cual: number;
  /** La mete creyendo que el salto no salta, y no había que hacerla. */
  readonly enBalde: boolean;
  /** Es la primera del sitio al que se salta. */
  readonly trasElSalto: boolean;
}
/** Lo que el núcleo va metiendo, por orden. Detrás de una que falla sigue, porque aún no sabe que ha fallado. */
function entradas({ instrucciones }: Programa, isa: SegunLaIsa, apuestaMal: boolean): readonly Entrada[] {
  const salto = instrucciones.findIndex(({ usa }) => usa === 'saltos');
  const todas = instrucciones.map((_, cual) => cual);
  if (salto === -1) return todas.map((cual) => ({ cual, enBalde: false, trasElSalto: false }));
  const lasDeDetras = apuestaMal ? todas.slice(salto + 1) : [];
  return isa.cuentan.flatMap((cual, i) => [
    { cual, enBalde: false, trasElSalto: isa.cuentan[i - 1] === salto },
    ...(cual === salto ? lasDeDetras.map((otra) => ({ cual: otra, enBalde: true, trasElSalto: false })) : []),
  ]);
}

/** Quién ha dado el último valor de cada registro. */
type Dan = ReadonlyMap<number, Ida>;

/** Cuándo se calcula: con los datos hechos y una unidad libre. */
function sitio(
  { instrucciones }: Programa,
  nucleo: Nucleo,
  { cual, entra, dan }: { readonly cual: number; readonly entra: number; readonly dan: Dan },
  idas: readonly Ida[],
): Ida {
  const { lee = [], usa = 'alu' } = instrucciones[cual] ?? {};
  const conSusDatos = Math.max(0, ...lee.map((registro) => dan.get(registro)?.lista ?? 0));
  if (usa === 'copia' && nucleo.casillas > 16)
    return { cual, entra, calcula: entra, lista: Math.max(entra, conSusDatos), unidad: null, puesto: 0 };
  const unidad = usa === 'copia' || nucleo.unidades[usa] === 0 ? 'alu' : usa;
  const ocupadas = (en: number): number =>
    idas.filter((otra) => otra.unidad === unidad && otra.calcula === en).length;
  const anterior = nucleo.enOrden ? (idas.at(-1)?.lista ?? 0) : 0;
  let calcula = Math.max(entra, anterior, conSusDatos) + 1;
  while (ocupadas(calcula) >= nucleo.unidades[unidad]) calcula += 1;
  const lista = calcula + (usa === 'agu' ? TRAER : 1) - 1;
  return { cual, entra, calcula, lista, unidad, puesto: ocupadas(calcula) };
}

/** Descifra por orden, calcula en cuanto puede y apunta por orden. */
export function correr(programa: Programa, nucleo: Nucleo, apuesta: Apuesta = 'salta'): Corrida {
  const { instrucciones } = programa;
  const isa = segunLaIsa(programa);
  const noConoce = nucleo.conoceLasNuevas ? -1 : instrucciones.findIndex(({ nueva }) => nueva !== undefined);
  /** Se entera de por dónde sigue cuando comprueba el salto, y no antes. */
  const seEnteraTarde = nucleo.enOrden || apuesta === 'sigue';
  const viajes: Viaje[] = [];
  let dan: Dan = new Map();
  let salto: { readonly ida: Ida; readonly dan: Dan } | null = null;
  let turno = { ciclo: 1, entrados: 0 };
  let cuenta = 0;
  let parada: number | null = null;

  for (const { cual, enBalde, trasElSalto } of entradas(programa, isa, !nucleo.enOrden && seEnteraTarde)) {
    if (trasElSalto && salto !== null) {
      turno = { ciclo: (seEnteraTarde ? salto.ida.calcula : salto.ida.entra) + 1, entrados: 0 };
      ({ dan } = salto);
    } else if (turno.entrados === nucleo.ancho) turno = { ciclo: turno.ciclo + 1, entrados: 0 };
    const entra = nucleo.enOrden ? Math.max(turno.ciclo, viajes.at(-1)?.calcula ?? 0) : turno.ciclo;
    /** Desde cuándo sabe que esta no cuenta, si ya hay algo que lo diga. */
    const seSabe = parada ?? (enBalde && salto !== null ? salto.ida.calcula + 1 : null);
    if (seSabe !== null && entra >= seSabe) continue;
    turno = { ciclo: entra, entrados: turno.entrados + 1 };

    const ida = sitio(programa, nucleo, { cual, entra, dan }, viajes);
    const { escribe = null, usa } = instrucciones[cual] ?? {};
    if (escribe !== null) dan = new Map([...dan, [escribe, ida]]);
    if (usa === 'saltos') salto = { ida, dan };

    if (seSabe !== null) {
      viajes.push({ ...ida, acaba: null, seTira: seSabe, falla: false });
      continue;
    }
    // La que no conoce la deja en cuanto la mira. Las demás, cuando les toca el turno.
    const suTurno = cual === noConoce ? entra + 1 : Math.max(cuenta, ida.lista + 1);
    const falla = cual === noConoce || cual === isa.falla;
    viajes.push({ ...ida, acaba: falla ? null : suTurno, seTira: falla ? suTurno : null, falla });
    if (falla) parada = suTurno;
    else cuenta = suTurno;
  }
  return {
    nucleo,
    viajes,
    registros: isa.registros,
    final: parada ?? cuenta,
    seHaParado: parada !== null,
  };
}

/** Cuántas instrucciones cuentan ya para el programa. */
export const acabadas = ({ viajes }: Corrida, ciclo: number): number =>
  viajes.filter(({ acaba }) => acaba !== null && acaba <= ciclo).length;

/**
 * Lo que calcula cada instrucción del programa. Las que van detrás de una que falla no cuentan, pero también se
 * calculan: su resultado es el que darían si la que falla no estuviera.
 */
export function resultados({ instrucciones, lista }: Programa): ReadonlyMap<number, bigint> {
  const { falla } = segunLaIsa({ instrucciones, lista });
  const quedan = instrucciones.flatMap((instruccion, cual) =>
    cual === falla ? [] : [{ instruccion, cual }],
  );
  const { cuentan, registros } = segunLaIsa({ instrucciones: quedan.map((una) => una.instruccion), lista });
  return new Map(
    cuentan.flatMap((puesto, i) => {
      const suya = quedan[puesto];
      const valor = registros[i + 1]?.[suya?.instruccion.escribe ?? BANDERAS];
      return suya === undefined || valor === undefined ? [] : [[suya.cual, valor] as const];
    }),
  );
}

/** Lo que ve el programa en sus registros. */
export const registrosEn = (corrida: Corrida, ciclo: number): readonly bigint[] =>
  corrida.registros[acabadas(corrida, ciclo)] ?? [];

export interface Casillas {
  /** Las que guardan algún valor que hace falta. */
  readonly enUso: ReadonlySet<number>;
  /** Dónde está el valor de cada registro del programa. */
  readonly deCadaRegistro: ReadonlyMap<number, number>;
  /**
   * Las que han pedido los viajes que no se han tirado, y todavía hacen falta. Una copia no pide ninguna, y va con la
   * del registro que copia.
   */
  readonly pedidas: readonly { readonly viaje: Viaje; readonly registro: number; readonly casilla: number }[];
}
/** La primera que se pide, y cuánto hay de una a otra. Van separadas para que quepa delante lo que guardan. */
const LIBRES = { primera: 31, cada: 3 } as const;
/**
 * Al entrar, cada instrucción pide una casilla para su resultado, salvo las copias, que se apuntan en la que ya tiene el
 * número. Al contar, suelta la que tenía el valor anterior del mismo registro, si no queda ningún otro apuntado en ella.
 * Si se tira, suelta la suya.
 */
export function casillasDe(
  { instrucciones }: Programa,
  { nucleo, viajes }: Corrida,
  ciclo: number,
): Casillas {
  const deCadaRegistro = new Map(Array.from({ length: 16 }, (_, registro) => [registro, registro]));
  if (nucleo.casillas === 16) return { enUso: new Set(deCadaRegistro.values()), deCadaRegistro, pedidas: [] };
  /** Dónde tiene que mirar la siguiente que entre, aunque lo de delante no cuente todavía. */
  const dondeMirar = new Map(deCadaRegistro);
  const pedidas = viajes.flatMap((viaje, i) => {
    const { escribe: registro = null, lee = [] } = instrucciones[viaje.cual] ?? {};
    const dentro = viaje.entra <= ciclo && (viaje.seTira === null || viaje.seTira > ciclo);
    // Las banderas tienen sus propias casillas, que no son estas.
    if (!dentro || registro === null || registro === BANDERAS) return [];
    const suya = LIBRES.primera + LIBRES.cada * i;
    const casilla = viaje.unidad === null ? (dondeMirar.get(lee[0] ?? registro) ?? suya) : suya;
    dondeMirar.set(registro, casilla);
    return [{ viaje, registro, casilla }];
  });
  for (const { viaje, registro, casilla } of pedidas)
    if (viaje.acaba !== null && viaje.acaba <= ciclo) deCadaRegistro.set(registro, casilla);
  const valen = new Set(deCadaRegistro.values());
  const vigentes = pedidas.filter(
    ({ viaje: { acaba }, registro, casilla }) =>
      acaba === null || acaba > ciclo || deCadaRegistro.get(registro) === casilla,
  );
  return {
    enUso: new Set([...valen, ...vigentes.map(({ casilla }) => casilla)]),
    deCadaRegistro,
    pedidas: vigentes,
  };
}
