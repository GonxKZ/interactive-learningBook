import { VARIABLES } from './programa.ts';
import type { Entero, Instruccion, Operador, Puntero, Variable } from './programa.ts';

/**
 * Cuatro respuestas a la misma pregunta: a qué se puede llegar con un puntero.
 *
 * `concreto` solo mira la dirección. Los otros tres son PVI, PNVI-plain y PNVI-ae-udi,
 * con las reglas del anexo B de N3005 (B.2.3).
 */
export const MODELOS = ['concreto', 'por-los-enteros', 'pnvi-simple', 'pnvi-ae-udi'] as const;
export type Modelo = (typeof MODELOS)[number];

/** `x` va delante de `y` y no queda hueco entre las dos. */
export const DIRECCION: Readonly<Record<Variable, number>> = { x: 0x1000, y: 0x1004 };
export const TAMANO = 4;

export type Procedencia =
  | { readonly clase: 'vacia' }
  | { readonly clase: 'de'; readonly variable: Variable }
  /** Al final de una variable y al principio de otra: `dudas[duda]` dice cuáles siguen siendo posibles. */
  | { readonly clase: 'dudosa'; readonly duda: number };

export interface Valor {
  readonly direccion: number;
  readonly procedencia: Procedencia;
}

export type ClaseDeFalta =
  'sin-valor' | 'sin-procedencia' | 'se-sale' | 'fuera' | 'mal-alineado' | 'sin-memoria';

export interface Falta {
  readonly clase: ClaseDeFalta;
  readonly nombre: Puntero | Entero;
}

export interface Estado {
  readonly memoria: Readonly<Record<Variable, number>>;
  readonly punteros: Readonly<Partial<Record<Puntero, Valor>>>;
  readonly enteros: Readonly<Partial<Record<Entero, Valor>>>;
  readonly expuestas: readonly Variable[];
  readonly dudas: readonly (readonly Variable[])[];
  readonly leido: number | null;
  readonly falta: Falta | null;
  /** Cuántas instrucciones se han intentado. Si hay falta, la última es la culpable. */
  readonly paso: number;
}

export const INICIAL: Estado = {
  memoria: { x: 1, y: 2 },
  punteros: {},
  enteros: {},
  expuestas: [],
  dudas: [],
  leido: null,
  falta: null,
  paso: 0,
};

const VACIA: Procedencia = { clase: 'vacia' };
const de = (variable: Variable): Procedencia => ({ clase: 'de', variable });

const contiene = (variable: Variable, direccion: number): boolean =>
  direccion >= DIRECCION[variable] && direccion < DIRECCION[variable] + TAMANO;
const alcanza = (variable: Variable, direccion: number): boolean =>
  contiene(variable, direccion) || direccion === DIRECCION[variable] + TAMANO;

const conFalta = (estado: Estado, clase: ClaseDeFalta, nombre: Puntero | Entero): Estado => ({
  ...estado,
  falta: { clase, nombre },
});
const conPuntero = (estado: Estado, en: Puntero, valor: Valor): Estado => ({
  ...estado,
  punteros: { ...estado.punteros, [en]: valor },
});
const conEntero = (estado: Estado, en: Entero, valor: Valor): Estado => ({
  ...estado,
  enteros: { ...estado.enteros, [en]: valor },
});

function candidatas(estado: Estado, procedencia: Procedencia): readonly Variable[] {
  if (procedencia.clase === 'de') return [procedencia.variable];
  return procedencia.clase === 'dudosa' ? (estado.dudas[procedencia.duda] ?? []) : [];
}

/** Se queda con las variables que admiten lo que se va a hacer. Lo decidido vale para todas las copias. */
function decidir(
  estado: Estado,
  procedencia: Procedencia,
  admite: (variable: Variable) => boolean,
): Estado | undefined {
  const quedan = candidatas(estado, procedencia).filter(admite);
  if (quedan.length === 0) return undefined;
  if (procedencia.clase !== 'dudosa') return estado;
  return { ...estado, dudas: estado.dudas.map((duda, cual) => (cual === procedencia.duda ? quedan : duda)) };
}

function avanzar(
  modelo: Modelo,
  estado: Estado,
  { en, de: origen, pasos }: Extract<Instruccion, { clase: 'avanza' }>,
): Estado {
  const valor = estado.punteros[origen];
  if (valor === undefined) return conFalta(estado, 'sin-valor', origen);
  const direccion = valor.direccion + pasos * TAMANO;
  const { procedencia } = valor;
  if (modelo === 'concreto') return conPuntero(estado, en, { direccion, procedencia });
  if (procedencia.clase === 'vacia') return conFalta(estado, 'sin-procedencia', origen);
  const decidido = decidir(estado, procedencia, (variable) => alcanza(variable, direccion));
  return decidido === undefined
    ? conFalta(estado, 'se-sale', origen)
    : conPuntero(decidido, en, { direccion, procedencia });
}

function aEntero(
  modelo: Modelo,
  estado: Estado,
  { en, de: origen }: Extract<Instruccion, { clase: 'a-entero' }>,
): Estado {
  const valor = estado.punteros[origen];
  if (valor === undefined) return conFalta(estado, 'sin-valor', origen);
  if (modelo === 'concreto' || modelo === 'por-los-enteros') return conEntero(estado, en, valor);
  if (valor.procedencia.clase === 'vacia' && valor.direccion !== 0)
    return conFalta(estado, 'sin-procedencia', origen);
  const nuevo = conEntero(estado, en, { direccion: valor.direccion, procedencia: VACIA });
  if (modelo === 'pnvi-simple') return nuevo;
  const expone = candidatas(estado, valor.procedencia);
  return {
    ...nuevo,
    expuestas: VARIABLES.filter(
      (variable) => estado.expuestas.includes(variable) || expone.includes(variable),
    ),
  };
}

function aPuntero(
  modelo: Modelo,
  estado: Estado,
  { en, de: origen }: Extract<Instruccion, { clase: 'a-puntero' }>,
): Estado {
  const valor = estado.enteros[origen];
  if (valor === undefined) return conFalta(estado, 'sin-valor', origen);
  if (modelo === 'concreto' || modelo === 'por-los-enteros') return conPuntero(estado, en, valor);
  const { direccion } = valor;
  const posibles = VARIABLES.filter((variable) =>
    modelo === 'pnvi-simple'
      ? contiene(variable, direccion)
      : estado.expuestas.includes(variable) && alcanza(variable, direccion),
  );
  const [primera] = posibles;
  if (primera === undefined) return conPuntero(estado, en, { direccion, procedencia: VACIA });
  if (posibles.length === 1) return conPuntero(estado, en, { direccion, procedencia: de(primera) });
  return conPuntero({ ...estado, dudas: [...estado.dudas, posibles] }, en, {
    direccion,
    procedencia: { clase: 'dudosa', duda: estado.dudas.length },
  });
}

const CUENTAS: Readonly<Record<Operador, (izquierda: number, derecha: number) => number>> = {
  '+': (izquierda, derecha) => izquierda + derecha,
  '-': (izquierda, derecha) => izquierda - derecha,
  '^': (izquierda, derecha) => izquierda ^ derecha,
  '&': (izquierda, derecha) => izquierda & derecha,
  '|': (izquierda, derecha) => izquierda | derecha,
};

/** En PVI los enteros también tienen procedencia, y al operar con dos distintas se pierde. */
function juntar(operador: Operador, izquierda: Procedencia, derecha: Procedencia): Procedencia {
  if (derecha.clase === 'vacia') return izquierda;
  if (operador === '-') return VACIA;
  if (izquierda.clase === 'vacia') return derecha;
  return izquierda.clase === 'de' && derecha.clase === 'de' && izquierda.variable === derecha.variable
    ? izquierda
    : VACIA;
}

function calcular(
  estado: Estado,
  { en, izquierda, operador, derecha }: Extract<Instruccion, { clase: 'calcula' }>,
): Estado {
  const uno = estado.enteros[izquierda];
  if (uno === undefined) return conFalta(estado, 'sin-valor', izquierda);
  const otro =
    typeof derecha === 'number' ? { direccion: derecha, procedencia: VACIA } : estado.enteros[derecha];
  if (otro === undefined)
    return typeof derecha === 'number' ? estado : conFalta(estado, 'sin-valor', derecha);
  return conEntero(estado, en, {
    // Las direcciones de esta máquina tienen 32 bits y la cuenta da la vuelta.
    direccion: CUENTAS[operador](uno.direccion, otro.direccion) | 0,
    procedencia: juntar(operador, uno.procedencia, otro.procedencia),
  });
}

function acceder(
  modelo: Modelo,
  estado: Estado,
  por: Puntero,
): { readonly estado: Estado; readonly variable: Variable | undefined } {
  const falla = (clase: ClaseDeFalta) => ({ estado: conFalta(estado, clase, por), variable: undefined });
  const valor = estado.punteros[por];
  if (valor === undefined) return falla('sin-valor');
  const { direccion, procedencia } = valor;
  const torcida = direccion % TAMANO !== 0;
  const justa = (variable: Variable): boolean => DIRECCION[variable] === direccion;
  if (modelo === 'concreto') {
    if (torcida) return falla('mal-alineado');
    const variable = VARIABLES.find(justa);
    return variable === undefined ? falla('sin-memoria') : { estado, variable };
  }
  if (procedencia.clase === 'vacia') return falla('sin-procedencia');
  // Puede estar dentro de su variable y no valer, así que esto se dice antes que «cae fuera».
  if (torcida) return falla('mal-alineado');
  const decidido = decidir(estado, procedencia, justa);
  return decidido === undefined ? falla('fuera') : { estado: decidido, variable: VARIABLES.find(justa) };
}

function hacer(modelo: Modelo, estado: Estado, instruccion: Instruccion): Estado {
  switch (instruccion.clase) {
    case 'toma':
      return conPuntero(estado, instruccion.en, {
        direccion: DIRECCION[instruccion.de],
        procedencia: modelo === 'concreto' ? VACIA : de(instruccion.de),
      });
    case 'avanza':
      return avanzar(modelo, estado, instruccion);
    case 'a-entero':
      return aEntero(modelo, estado, instruccion);
    case 'a-puntero':
      return aPuntero(modelo, estado, instruccion);
    case 'pone':
      return conEntero(estado, instruccion.en, { direccion: instruccion.numero, procedencia: VACIA });
    case 'calcula':
      return calcular(estado, instruccion);
    case 'escribe': {
      const { estado: despues, variable } = acceder(modelo, estado, instruccion.por);
      return variable === undefined
        ? despues
        : { ...despues, memoria: { ...despues.memoria, [variable]: instruccion.valor } };
    }
    case 'lee': {
      const { estado: despues, variable } = acceder(modelo, estado, instruccion.por);
      return variable === undefined ? despues : { ...despues, leido: despues.memoria[variable] };
    }
  }
}

/** Un paso más. Después de una falta no hay nada que ejecutar: el modelo ya no promete nada. */
export function avanzarUnPaso(modelo: Modelo, estado: Estado, instruccion: Instruccion): Estado {
  return estado.falta === null ? { ...hacer(modelo, estado, instruccion), paso: estado.paso + 1 } : estado;
}

export const ejecutar = (modelo: Modelo, instrucciones: readonly Instruccion[]): Estado =>
  instrucciones.reduce((estado, instruccion) => avanzarUnPaso(modelo, estado, instruccion), INICIAL);
