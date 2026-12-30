/** Ejecutar el programa: qué hace cada línea con las variables. Todo puro y sin textos. */
import {
  operar,
  recorrer,
  SIN_AVISOS,
  type Avisos,
  type Entrada,
  type Etapa,
  type Operacion,
} from '../comun/camino.ts';
import {
  compararFlotantes,
  decodificar,
  FORMATOS,
  leerTexto,
  patronDeTexto,
  redondear,
  valorDe,
  type FormatoFlotante,
  type Orden,
} from '../comun/flotante.ts';
import {
  CERO,
  dividirRacionales,
  multiplicarRacionales,
  restarRacionales,
  sumarRacionales,
  type Racional,
} from '../comun/racional.ts';
import type {
  ConfiguracionDeFlotante,
  CuentaViva,
  Dato,
  EstadoDeFlotante,
  Linea,
  VariableViva,
} from './estado.ts';

type LineaDeCuenta = Linea & { readonly clase: 'cuenta' };

export const formatoDe = ({ formato }: Pick<EstadoDeFlotante, 'formato'>): FormatoFlotante =>
  FORMATOS[formato];

const EXACTAS: Readonly<Record<Operacion, (a: Racional, b: Racional) => Racional | null>> = {
  sumar: sumarRacionales,
  restar: restarRacionales,
  multiplicar: multiplicarRacionales,
  dividir: dividirRacionales,
};

export const hacerExacta = (operacion: Operacion, a: Racional | null, b: Racional | null): Racional | null =>
  a === null || b === null ? null : EXACTAS[operacion](a, b);

/* Empezar ---------------------------------------------------------------------------------------- */

function variableDe(f: FormatoFlotante, { nombre, texto }: Dato): VariableViva {
  const leido = leerTexto(f, texto);
  // Un número escrito en el programa lo redondea el compilador, y siempre al más cercano.
  const patron = patronDeTexto(f, texto);
  if (leido === null || patron === null) return { nombre, escrito: texto, patron: 0n, exacto: CERO };
  const exacto = leido.clase === 'numero' ? leido.valor : leido.clase === 'cero' ? CERO : valorDe(f, patron);
  return { nombre, escrito: texto, patron, exacto };
}

/** Un número escrito dentro de una línea, como el 1 de `s = x + 1`. Se llama como lo que vale. */
export const esConstante = (nombre: string): boolean => /^\d/u.test(nombre);

const asignadasPor = (linea: Linea): readonly string[] => (linea.clase === 'compara' ? [] : [linea.en]);

export function empezar(configuracion: ConfiguracionDeFlotante): EstadoDeFlotante {
  const { formato, modo, subnormales, porDentro, datos, lineas } = configuracion;
  const deDatos = datos.map((dato) => variableDe(FORMATOS[formato], dato));
  const nombres = new Set(datos.map(({ nombre }) => nombre));
  const nuevas = [...new Set(lineas.flatMap(asignadasPor))].filter((nombre) => !nombres.has(nombre));
  return {
    formato,
    modo,
    subnormales,
    porDentro,
    datos,
    lineas,
    linea: 0,
    vueltas: 0,
    variables: [
      ...deDatos,
      ...nuevas.map((nombre) => ({ nombre, escrito: null, patron: null, exacto: null })),
    ],
    respuestas: lineas.map(() => null),
    cuenta: null,
    avisos: SIN_AVISOS,
  };
}

/* Mirar ------------------------------------------------------------------------------------------- */

export const variable = ({ variables }: EstadoDeFlotante, nombre: string): VariableViva | undefined =>
  variables.find((una) => una.nombre === nombre);

/** Los bits de una variable. La que nadie ha escrito se toma por `NaN`: ningún programa de la mesa la lee. */
export const bitsDe = (estado: EstadoDeFlotante, nombre: string): bigint =>
  variable(estado, nombre)?.patron ?? formatoDe(estado).nan;

export interface CuentaMirada {
  readonly linea: LineaDeCuenta;
  readonly entrada: Entrada;
  readonly etapas: readonly [Etapa, ...Etapa[]];
  readonly hechas: number;
}

/** La cuenta que hay a la vista, con todas sus etapas y cuántas se han hecho. */
export function mirarCuenta(estado: EstadoDeFlotante): CuentaMirada | null {
  const { cuenta, lineas, modo, subnormales } = estado;
  const linea = cuenta === null ? undefined : lineas[cuenta.linea];
  if (cuenta === null || linea?.clase !== 'cuenta') return null;
  const { a, b, hechas } = cuenta;
  const entrada = { formato: formatoDe(estado), operacion: linea.operacion, a, b, modo, subnormales };
  return { linea, entrada, etapas: recorrer(entrada), hechas };
}

/** Un subnormal cuando están apagados: para el procesador es un cero con su signo. */
export function comoLoVe({ subnormales, ...estado }: EstadoDeFlotante, patron: bigint): bigint {
  const f = FORMATOS[estado.formato];
  return !subnormales && decodificar(f, patron).clase === 'subnormal' ? patron & f.bitSigno : patron;
}

export interface Hueco {
  /** El resultado exacto de la cuenta, antes de redondear. */
  readonly exacto: Racional;
  /** Los dos números del formato entre los que cae. Son el mismo si cae justo en uno. */
  readonly abajo: bigint;
  readonly arriba: bigint;
}

/**
 * Entre qué dos números cae el resultado exacto de la cuenta que hay a la vista. `null` si no hay número,
 * como en 0/0.
 */
export function huecoDe(estado: EstadoDeFlotante): Hueco | null {
  const mirada = mirarCuenta(estado);
  if (mirada === null) return null;
  const f = formatoDe(estado);
  const { operacion, a, b } = mirada.entrada;
  const [x, y] = [valorDe(f, comoLoVe(estado, a)), valorDe(f, comoLoVe(estado, b))];
  const exacto = hacerExacta(operacion, x, y);
  if (exacto === null) return null;
  const [abajo, arriba] = [redondear(f, exacto, 'hacia-abajo'), redondear(f, exacto, 'hacia-arriba')];
  // Sin subnormales, entre el cero y el menor normal no hay ninguna marca.
  const menor = 1n << BigInt(f.bitsFraccion);
  const existe = (patron: bigint): boolean => {
    const magnitud = patron & ~f.bitSigno;
    return estado.subnormales || magnitud === 0n || magnitud >= menor;
  };
  if (existe(abajo) && existe(arriba)) return { exacto, abajo, arriba };
  return exacto.num > 0n
    ? { exacto, abajo: 0n, arriba: menor }
    : { exacto, abajo: menor | f.bitSigno, arriba: f.bitSigno };
}

/* Avanzar ----------------------------------------------------------------------------------------- */

const juntarAvisos = (antes: Avisos, nuevos: Avisos): Avisos => ({
  invalida: antes.invalida || nuevos.invalida,
  entreCero: antes.entreCero || nuevos.entreCero,
  desborda: antes.desborda || nuevos.desborda,
  seQuedaCorto: antes.seQuedaCorto || nuevos.seQuedaCorto,
  inexacta: antes.inexacta || nuevos.inexacta,
});

function guardar(
  estado: EstadoDeFlotante,
  nombre: string,
  patron: bigint,
  exacto: Racional | null,
): readonly VariableViva[] {
  return estado.variables.map((una) =>
    una.nombre === nombre ? { nombre, escrito: null, patron, exacto } : una,
  );
}

/** Lo que ha pasado en un paso, sin palabras. */
export type Avance =
  | { readonly clase: 'etapa'; readonly linea: LineaDeCuenta; readonly etapa: Etapa }
  | {
      readonly clase: 'guardada';
      readonly linea: Linea;
      readonly nombre: string;
      readonly patron: bigint;
      readonly exacto: Racional | null;
    }
  | {
      readonly clase: 'comparada';
      readonly linea: Linea;
      readonly a: bigint;
      readonly b: bigint;
      readonly orden: Orden;
      readonly volcado: boolean;
    }
  | { readonly clase: 'siguiente'; readonly nombre: string; readonly patron: bigint };

export interface Paso {
  readonly estado: EstadoDeFlotante;
  readonly avances: readonly Avance[];
}

function hacerCuenta(estado: EstadoDeFlotante, linea: LineaDeCuenta): Paso {
  const numero = estado.linea;
  const aMedias = estado.cuenta?.linea === numero && estado.cuenta.hechas > 0 && !acabada(estado);
  const cuenta: CuentaViva = aMedias
    ? estado.cuenta
    : { linea: numero, a: bitsDe(estado, linea.a), b: bitsDe(estado, linea.b), hechas: 0 };
  const conCuenta = { ...estado, cuenta };
  const mirada = mirarCuenta(conCuenta);
  if (mirada === null) return { estado, avances: [] };
  const { etapas, entrada } = mirada;
  const hechas = estado.porDentro ? cuenta.hechas + 1 : etapas.length;
  const nuevas = etapas
    .slice(estado.porDentro ? cuenta.hechas : etapas.length, hechas)
    .map((etapa): Avance => ({ clase: 'etapa', linea, etapa }));
  const siguiente = { ...conCuenta, cuenta: { ...cuenta, hechas } };
  if (hechas < etapas.length) return { estado: siguiente, avances: nuevas };
  const { patron, avisos } = operar(entrada);
  const exacto = hacerExacta(
    linea.operacion,
    variable(estado, linea.a)?.exacto ?? null,
    variable(estado, linea.b)?.exacto ?? null,
  );
  return {
    estado: {
      ...siguiente,
      linea: numero + 1,
      variables: guardar(estado, linea.en, patron, exacto),
      avisos: juntarAvisos(estado.avisos, avisos),
    },
    avances: [...nuevas, { clase: 'guardada', linea, nombre: linea.en, patron, exacto }],
  };
}

/** Si la cuenta que hay a la vista ya ha dado todas sus etapas. */
export function acabada(estado: EstadoDeFlotante): boolean {
  const mirada = mirarCuenta(estado);
  return mirada !== null && mirada.hechas >= mirada.etapas.length;
}

/** Hace el paso siguiente del programa; `null` si ya ha terminado. */
export function avanzar(estado: EstadoDeFlotante): Paso | null {
  const { linea: numero, lineas } = estado;
  const linea = lineas[numero];
  if (linea === undefined) return null;
  switch (linea.clase) {
    case 'cuenta':
      return hacerCuenta(estado, linea);
    case 'copia': {
      const patron = bitsDe(estado, linea.de);
      const exacto = variable(estado, linea.de)?.exacto ?? null;
      return {
        estado: { ...estado, linea: numero + 1, variables: guardar(estado, linea.en, patron, exacto) },
        avances: [{ clase: 'guardada', linea, nombre: linea.en, patron, exacto }],
      };
    }
    case 'compara': {
      const [a, b] = [bitsDe(estado, linea.a), bitsDe(estado, linea.b)];
      const [vistoA, vistoB] = [comoLoVe(estado, a), comoLoVe(estado, b)];
      const orden = compararFlotantes(formatoDe(estado), vistoA, vistoB);
      return {
        estado: {
          ...estado,
          linea: numero + 1,
          respuestas: estado.respuestas.with(numero, orden === 'igual'),
        },
        avances: [{ clase: 'comparada', linea, a, b, orden, volcado: vistoA !== a || vistoB !== b }],
      };
    }
    case 'siguiente': {
      const f = formatoDe(estado);
      const patron = BigInt.asUintN(f.anchura, bitsDe(estado, linea.en) + 1n);
      const vueltas = estado.vueltas + 1;
      const acaba = vueltas >= linea.veces;
      return {
        estado: {
          ...estado,
          linea: acaba ? numero + 1 : numero,
          vueltas: acaba ? 0 : vueltas,
          variables: guardar(estado, linea.en, patron, valorDe(f, patron)),
        },
        avances: [{ clase: 'siguiente', nombre: linea.en, patron }],
      };
    }
  }
}

/* El censo de los patrones ------------------------------------------------------------------------ */

export const ZONAS = [
  'cero',
  'entre-cero-y-uno',
  'de-uno-a-dos',
  'desde-dos',
  'infinito',
  'nan',
  'negativos',
] as const;
export type Zona = (typeof ZONAS)[number];

/** Cuántos patrones de cada zona hay entre el primero de todos y `hasta`, los dos incluidos. */
export function censoHasta(f: FormatoFlotante, hasta: bigint): Readonly<Record<Zona, number>> {
  const uno = BigInt(f.sesgo) << BigInt(f.bitsFraccion);
  const dos = uno + (1n << BigInt(f.bitsFraccion));
  const cuantos = (desde: bigint, final: bigint): number => {
    const ultimo = hasta < final - 1n ? hasta : final - 1n;
    return ultimo < desde ? 0 : Number(ultimo - desde + 1n);
  };
  return {
    cero: cuantos(0n, 1n),
    'entre-cero-y-uno': cuantos(1n, uno),
    'de-uno-a-dos': cuantos(uno, dos),
    'desde-dos': cuantos(dos, f.infinito),
    infinito: cuantos(f.infinito, f.infinito + 1n),
    nan: cuantos(f.infinito + 1n, f.bitSigno),
    negativos: cuantos(f.bitSigno, f.bitSigno << 1n),
  };
}

/** Cuántos enteros hay entre los patrones que van del 0 a `hasta`, sin contar los que llevan signo menos. */
export function enterosVistos(f: FormatoFlotante, hasta: bigint): number {
  let cuantos = 0;
  for (let patron = 0n; patron <= hasta && patron < f.infinito; patron += 1n)
    if (valorDe(f, patron)?.den === 1n) cuantos += 1;
  return cuantos;
}

/** Si el programa recorre los patrones, hasta dónde ha llegado. */
export function recorrido({ lineas, ...estado }: EstadoDeFlotante): bigint | null {
  const linea = lineas.find((una) => una.clase === 'siguiente');
  if (linea === undefined) return null;
  return estado.variables.find(({ nombre }) => nombre === linea.en)?.patron ?? null;
}
