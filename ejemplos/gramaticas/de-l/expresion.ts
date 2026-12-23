// Lee una expresión regular y la deja en un árbol.
// region: arbol
export type Rango = [desde: number, hasta: number];
export type Expresion =
  | { clase: 'vacia' }
  | { clase: 'letra'; rangos: Rango[] }
  | { clase: 'seguidas'; a: Expresion; b: Expresion }
  | { clase: 'una-u-otra'; a: Expresion; b: Expresion }
  | { clase: 'repetida'; a: Expresion };
// endregion

export function leer(texto: string): Expresion {
  const letras = [...texto];
  let i = 0;

  function toma(): number {
    if (letras[i] === '\\') i += 1;
    const punto = letras[i]?.codePointAt(0);
    if (punto === undefined) throw new Error('la expresión no acaba bien');
    i += 1;
    return punto;
  }

  function corchetes(): Rango[] {
    const rangos: Rango[] = [];
    const menos = letras[i] === '^';
    if (menos) i += 1;
    while (letras[i] !== ']') {
      const desde = toma();
      const hayRango = letras[i] === '-' && letras[i + 1] !== ']';
      if (hayRango) i += 1;
      rangos.push([desde, hayRango ? toma() : desde]);
    }
    i += 1;
    return menos ? losDemas(rangos) : rangos;
  }

  function atomo(): Expresion {
    if (letras[i] === '(') {
      i += 1;
      const dentro = alternativa();
      if (letras[i] !== ')') throw new Error('falta un paréntesis');
      i += 1;
      return dentro;
    }
    if (letras[i] === '[') {
      i += 1;
      return { clase: 'letra', rangos: corchetes() };
    }
    const letra = toma();
    return { clase: 'letra', rangos: [[letra, letra]] };
  }

  // region: abreviaturas
  function repeticion(): Expresion {
    let a = atomo();
    for (;;) {
      if (letras[i] === '*') a = { clase: 'repetida', a };
      else if (letras[i] === '+')
        a = { clase: 'seguidas', a, b: { clase: 'repetida', a } };
      else if (letras[i] === '?')
        a = { clase: 'una-u-otra', a, b: { clase: 'vacia' } };
      else return a;
      i += 1;
    }
  }
  // endregion

  function secuencia(): Expresion {
    let a: Expresion = { clase: 'vacia' };
    while (i < letras.length && letras[i] !== '|' && letras[i] !== ')') {
      const b = repeticion();
      a = a.clase === 'vacia' ? b : { clase: 'seguidas', a, b };
    }
    return a;
  }

  function alternativa(): Expresion {
    let a = secuencia();
    while (letras[i] === '|') {
      i += 1;
      a = { clase: 'una-u-otra', a, b: secuencia() };
    }
    return a;
  }

  const todo = alternativa();
  if (i < letras.length) throw new Error(`sobra «${letras[i]}»`);
  return todo;
}

/** Todos los caracteres menos esos. */
function losDemas(rangos: Rango[]): Rango[] {
  const fuera: Rango[] = [];
  let desde = 0;
  for (const [a, b] of rangos.toSorted(([a], [b]) => a - b)) {
    if (a > desde) fuera.push([desde, a - 1]);
    desde = Math.max(desde, b + 1);
  }
  return [...fuera, [desde, 0x10ffff]];
}
