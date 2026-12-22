/**
 * Un bucle con dos números que el lector puede estropear. En cada vuelta se comprueban las tres cosas
 * que pide la demostración del capítulo: que el invariante siga valiendo, que la variante baje y que
 * al salir la respuesta sea buena.
 */
export interface Pareja {
  readonly a: number;
  readonly b: number;
}

export type IdCuerpo = 'resto' | 'restas' | 'intercambio' | 'igual' | 'suma' | 'resta-uno' | 'cociente';
export type IdGuarda = 'b-distinto-de-cero' | 'a-distinto-de-b';

export interface Configuracion extends Pareja {
  readonly cuerpo: IdCuerpo;
  readonly guarda: IdGuarda;
}

export interface Cuerpo {
  readonly texto: string;
  /** Las líneas de C que lo hacen, para quien quiera verlas. */
  readonly codigo: string;
  /** La pareja de después, o `null` si habría que dividir entre 0. */
  readonly hacer: (pareja: Pareja) => Pareja | null;
  readonly variante: { readonly nombre: string; readonly valor: (pareja: Pareja) => number };
}

const loQueMideB = { nombre: 'b', valor: ({ b }: Pareja): number => b };

export const CUERPOS: Readonly<Record<IdCuerpo, Cuerpo>> = {
  resto: {
    texto: 'Divide `a` entre `b` y sigue con `b` y el resto',
    codigo: 'int resto = a % b;\na = b;\nb = resto;',
    hacer: ({ a, b }) => (b === 0 ? null : { a: b, b: a % b }),
    variante: loQueMideB,
  },
  restas: {
    texto: 'Quítale el menor al mayor',
    codigo: 'if (a > b) a = a - b;\nelse b = b - a;',
    hacer: ({ a, b }) => (a > b ? { a: a - b, b } : { a, b: b - a }),
    variante: { nombre: 'a + b', valor: ({ a, b }) => a + b },
  },
  intercambio: {
    texto: 'Cambia `a` y `b` de sitio',
    codigo: 'int guardado = a;\na = b;\nb = guardado;',
    hacer: ({ a, b }) => ({ a: b, b: a }),
    variante: loQueMideB,
  },
  igual: {
    texto: 'No hagas nada',
    codigo: ';',
    hacer: (pareja) => pareja,
    variante: loQueMideB,
  },
  suma: {
    texto: 'Súmale `a` al segundo número',
    codigo: 'b = b + a;',
    hacer: ({ a, b }) => ({ a, b: b + a }),
    variante: loQueMideB,
  },
  'resta-uno': {
    texto: 'Quítale 1 al segundo número',
    codigo: 'b = b - 1;',
    hacer: ({ a, b }) => ({ a, b: Math.max(0, b - 1) }),
    variante: loQueMideB,
  },
  cociente: {
    texto: 'Divide `a` entre `b` y sigue con `b` y el cociente',
    codigo: 'int cociente = a / b;\na = b;\nb = cociente;',
    hacer: ({ a, b }) => (b === 0 ? null : { a: b, b: Math.floor(a / b) }),
    variante: loQueMideB,
  },
};

export interface Guarda {
  readonly codigo: string;
  readonly seLee: string;
  readonly sigue: (pareja: Pareja) => boolean;
}

export const GUARDAS: Readonly<Record<IdGuarda, Guarda>> = {
  'b-distinto-de-cero': {
    codigo: 'b != 0',
    seLee: 'mientras `b` no sea 0',
    sigue: ({ b }) => b !== 0,
  },
  'a-distinto-de-b': {
    codigo: 'a != b',
    seLee: 'mientras `a` y `b` sean distintos',
    sigue: ({ a, b }) => a !== b,
  },
};

export interface Variante {
  readonly nombre: string;
  readonly antes: number;
  readonly despues: number;
  readonly baja: boolean;
}

export interface Vuelta {
  readonly antes: Pareja;
  readonly despues: Pareja;
  /** El máximo común divisor de la pareja con la que acaba la vuelta. */
  readonly mcd: number;
  /** Si sigue siendo el de la pareja del principio. */
  readonly invariante: boolean;
  readonly variante: Variante;
}

export type Fin =
  | {
      readonly tipo: 'sale';
      readonly respuesta: number;
      readonly veredicto: 'buena' | 'mala' | 'nadie-la-prometio';
    }
  /** Vuelve a un estado por el que ya había pasado: lo que viene detrás se repetirá siempre. */
  | { readonly tipo: 'se-repite'; readonly desde: number; readonly hasta: number }
  | { readonly tipo: 'divide-entre-cero' }
  /** Se han gastado las vueltas. Con esto solo no se sabe si acabaría. */
  | { readonly tipo: 'tope' };

export interface Ejecucion {
  readonly configuracion: Configuracion;
  readonly inicial: Pareja;
  readonly actual: Pareja;
  readonly vueltas: readonly Vuelta[];
  readonly fin: Fin | null;
}

export const TOPE_DE_VUELTAS = 100;
export const NUMERO_MAXIMO = 9999;

/** El mayor número que divide a los dos. El de 0 y 0 no existe, y aquí se representa con un 0. */
export function mcd(a: number, b: number): number {
  let [uno, otro] = [a, b];
  while (otro !== 0) [uno, otro] = [otro, uno % otro];
  return uno;
}

function loQueContesta(inicial: Pareja, { a }: Pareja): Fin {
  const esperada = mcd(inicial.a, inicial.b);
  const veredicto = esperada === 0 ? 'nadie-la-prometio' : a === esperada ? 'buena' : 'mala';
  return { tipo: 'sale', respuesta: a, veredicto };
}

export function empezar(configuracion: Configuracion): Ejecucion {
  const inicial = { a: configuracion.a, b: configuracion.b };
  const sigue = GUARDAS[configuracion.guarda].sigue(inicial);
  return {
    configuracion,
    inicial,
    actual: inicial,
    vueltas: [],
    fin: sigue ? null : loQueContesta(inicial, inicial),
  };
}

const mismaPareja = (una: Pareja, otra: Pareja): boolean => una.a === otra.a && una.b === otra.b;

function buscarFin(ejecucion: Omit<Ejecucion, 'fin'>): Fin | null {
  const { configuracion, inicial, actual, vueltas } = ejecucion;
  if (!GUARDAS[configuracion.guarda].sigue(actual)) return loQueContesta(inicial, actual);
  const desde = vueltas.findIndex(({ antes }) => mismaPareja(antes, actual));
  if (desde !== -1) return { tipo: 'se-repite', desde, hasta: vueltas.length };
  return vueltas.length >= TOPE_DE_VUELTAS ? { tipo: 'tope' } : null;
}

/** Da una vuelta y apunta lo que ha pasado con el invariante y con la variante. */
export function darVuelta(ejecucion: Ejecucion): Ejecucion {
  if (ejecucion.fin !== null) return ejecucion;
  const { configuracion, inicial, actual } = ejecucion;
  const { hacer, variante } = CUERPOS[configuracion.cuerpo];
  const despues = hacer(actual);
  if (despues === null) return { ...ejecucion, fin: { tipo: 'divide-entre-cero' } };
  const [antesDeBajar, trasBajar] = [variante.valor(actual), variante.valor(despues)];
  const comun = mcd(despues.a, despues.b);
  const sinFin = {
    configuracion,
    inicial,
    actual: despues,
    vueltas: [
      ...ejecucion.vueltas,
      {
        antes: actual,
        despues,
        mcd: comun,
        invariante: comun === mcd(inicial.a, inicial.b),
        variante: {
          nombre: variante.nombre,
          antes: antesDeBajar,
          despues: trasBajar,
          baja: trasBajar < antesDeBajar,
        },
      },
    ],
  };
  return { ...sinFin, fin: buscarFin(sinFin) };
}

const acotar = (valor: number): number =>
  Number.isNaN(valor) ? 0 : Math.min(NUMERO_MAXIMO, Math.max(0, Math.trunc(valor)));

/** Los números que escriba el lector, llevados a enteros que la cuenta admite. */
export const normalizar = (configuracion: Configuracion): Configuracion => ({
  ...configuracion,
  a: acotar(configuracion.a),
  b: acotar(configuracion.b),
});
