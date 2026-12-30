/**
 * A cuáles de cuatro referencias se liga cada argumento, y por qué no a las demás. Las funciones van por orden de preferencia:
 * si a un argumento le valen varias, el compilador se queda con la primera.
 */
export const REFERENCIAS = ['int&', 'int&&', 'const int&&', 'const int&'] as const;
export type Referencia = (typeof REFERENCIAS)[number];

export const ARGUMENTOS = ['n', 'c', 'mover-n', 'mover-c', 'literal'] as const;
export type Argumento = (typeof ARGUMENTOS)[number];

/** De qué tipo es lo que se da. Los parámetros son siempre de `int`. */
export type Tipo = 'int' | 'double';

interface Clase {
  readonly lvalue: boolean;
  readonly constante: boolean;
}
export const CLASES: Readonly<Record<Argumento, Clase>> = {
  n: { lvalue: true, constante: false },
  c: { lvalue: true, constante: true },
  'mover-n': { lvalue: false, constante: false },
  'mover-c': { lvalue: false, constante: true },
  literal: { lvalue: false, constante: false },
};

/** Como se escribe en el programa. */
export function comoSeEscribe(argumento: Argumento, tipo: Tipo): string {
  switch (argumento) {
    case 'n':
    case 'c':
      return argumento;
    case 'mover-n':
      return 'std::move(n)';
    case 'mover-c':
      return 'std::move(c)';
    case 'literal':
      return tipo === 'int' ? '42' : '4.2';
  }
}

export interface Prueba {
  readonly cabe: boolean;
  readonly porque: string;
}

/** Qué pasa al ligar el argumento a esa referencia, y la razón. */
export function probar(argumento: Argumento, tipo: Tipo, referencia: Referencia): Prueba {
  const { lvalue, constante } = CLASES[argumento];
  if (tipo === 'double')
    return referencia === 'int&'
      ? { cabe: false, porque: 'Es un `double`, y una `int&` solo se liga a un `int` que ya exista.' }
      : {
          cabe: true,
          porque: 'Se hace con él un `int` nuevo, y la referencia se liga a ese. De dónde salió ya da igual.',
        };
  switch (referencia) {
    case 'int&':
      if (!lvalue)
        return { cabe: false, porque: 'Es un rvalue. Lo que se escribiera en él no lo vería nadie.' };
      return constante
        ? { cabe: false, porque: 'Es `const`, y por una `int&` se podría escribir en él.' }
        : { cabe: true, porque: 'Es un lvalue y no es `const`. Se podrá escribir en él.' };
    case 'int&&':
    case 'const int&&':
      if (lvalue)
        return {
          cabe: false,
          porque: 'Es un lvalue, y una `&&` solo se liga a lo que nadie va a volver a usar.',
        };
      if (constante && referencia === 'int&&')
        return { cabe: false, porque: 'Es `const`, y por una `int&&` se podría cambiar.' };
      return {
        cabe: true,
        porque: `Es un rvalue${referencia === 'int&&' ? ' y no es `const`' : ', y promete no cambiarlo'}.`,
      };
    case 'const int&':
      return { cabe: true, porque: 'Promete no cambiar nada, y así le vale cualquiera.' };
  }
}
