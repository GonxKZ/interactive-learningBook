/** Las reglas que sigue el compilador con una maleta: qué es `T`, en qué se queda cada tipo y qué se copia. */
import type { Argumento, Entrega, Parametro } from './estado.ts';

/** `Maleta`, con su `const` y sus `&`. */
export interface Tipo {
  readonly constante: boolean;
  /** 1 si es `&` y 2 si es `&&`. */
  readonly ref: 0 | 1 | 2;
}

interface LoQueSePasa {
  readonly codigo: string;
  readonly esVariable: boolean;
  readonly constante: boolean;
}

export const LO_QUE_SE_PASA: Readonly<Record<Argumento, LoQueSePasa>> = {
  azul: { codigo: 'azul', esVariable: true, constante: false },
  fija: { codigo: 'fija', esVariable: true, constante: true },
  temporal: { codigo: 'Maleta{}', esVariable: false, constante: false },
  movida: { codigo: 'std::move(azul)', esVariable: false, constante: false },
};

/** Lo que pone el parámetro alrededor de `T`. */
export const MOLDES: Readonly<Record<Parametro, Tipo>> = {
  T: { constante: false, ref: 0 },
  'T&': { constante: false, ref: 1 },
  'T const&': { constante: true, ref: 1 },
  'T&&': { constante: false, ref: 2 },
  'T const&&': { constante: true, ref: 2 },
};

const SIGNOS = ['', '&', '&&'] as const;
export const escribirRef = ({ ref }: Tipo): string => SIGNOS[ref];
export const escribir = (tipo: Tipo): string => `Maleta${tipo.constante ? ' const' : ''}${escribirRef(tipo)}`;

/** Lo que se deduce de `T`. En `T&&`, y solo en ella, una variable deja su `&` dentro. */
export function deducir(argumento: Argumento, parametro: Parametro): Tipo {
  const { esVariable, constante } = LO_QUE_SE_PASA[argumento];
  switch (parametro) {
    case 'T&&':
      return { constante, ref: esVariable ? 1 : 0 };
    case 'T&':
      return { constante, ref: 0 };
    case 'T':
    case 'T const&':
    case 'T const&&':
      return { constante: false, ref: 0 };
  }
}

/** ¿Coinciden dos referencias seguidas? Entonces solo puede quedar una. */
export const hayDos = (t: Tipo, molde: Tipo): boolean => t.ref > 0 && molde.ref > 0;

/** El tipo que queda al poner `T` en su sitio. De dos referencias seguidas queda la de menos `&`. */
export const juntar = (t: Tipo, molde: Tipo): Tipo => ({
  constante: t.constante || molde.constante,
  ref: hayDos(t, molde) ? (t.ref < molde.ref ? t.ref : molde.ref) : t.ref > 0 ? t.ref : molde.ref,
});

export const tipoDelParametro = (argumento: Argumento, parametro: Parametro): Tipo =>
  juntar(deducir(argumento, parametro), MOLDES[parametro]);

/** `&` pide una variable, o prometer que no se va a tocar. `&&` pide algo que no sea una variable. */
export function seLiga(argumento: Argumento, parametro: Parametro): boolean {
  const { esVariable } = LO_QUE_SE_PASA[argumento];
  const tipo = tipoDelParametro(argumento, parametro);
  return tipo.ref === 0 || (tipo.ref === 1 ? esVariable || tipo.constante : !esVariable);
}

export interface Entregada {
  readonly tipo: Tipo;
  /** Un nombre es siempre un lvalue. Lo que da una función que devuelve `&&` es un rvalue. */
  readonly esVariable: boolean;
}

/** Lo que le llega a `facturar`, o `null` si no compila. */
export function entregar(entrega: Entrega, t: Tipo, parametro: Tipo): Entregada | null {
  switch (entrega) {
    case 'nombre':
      return { tipo: { constante: parametro.constante, ref: 0 }, esVariable: true };
    case 'move':
      return { tipo: { constante: parametro.constante, ref: 2 }, esVariable: false };
    case 'forward': {
      // Pide una referencia a lo que diga `T`, y si el parámetro es constante y `T` no, no se la pueden dar.
      if (parametro.constante && !t.constante) return null;
      const tipo = juntar(t, MOLDES['T&&']);
      return { tipo, esVariable: tipo.ref === 1 };
    }
  }
}

/** Para vaciar una maleta hace falta permiso, que lo da el rvalue, y que no sea constante. */
export const loQueHaceFacturar = ({ tipo, esVariable }: Entregada): 'copia' | 'mueve' =>
  esVariable || tipo.constante ? 'copia' : 'mueve';
