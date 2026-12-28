/** Lee una expresión regular y la deja en un árbol. Es la de `ejemplos/gramaticas/de-l/expresion.ts`, sin excepciones. */

/** Del primero al último, los dos incluidos, en escalares Unicode. */
export type Rango = readonly [desde: number, hasta: number];
export type Expresion =
  | { readonly clase: 'vacia' }
  /** Una letra de las que caben en esos rangos. `escrita` es como está en la expresión. */
  | { readonly clase: 'letra'; readonly rangos: readonly Rango[]; readonly escrita: string }
  | { readonly clase: 'seguidas'; readonly a: Expresion; readonly b: Expresion }
  | { readonly clase: 'una-u-otra'; readonly a: Expresion; readonly b: Expresion }
  | { readonly clase: 'repetida'; readonly a: Expresion };

export type Leida = { readonly expresion: Expresion } | { readonly error: string };

/** Lo leído hasta un sitio. Un error corta la lectura, y sube hasta arriba sin que nadie lo toque. */
type Trozo = { readonly e: Expresion; readonly i: number } | { readonly error: string };

const letraDe = (escrita: string): number => escrita.codePointAt(0) ?? 0;

export function leerExpresion(texto: string): Leida {
  const letras = Array.from(texto);

  /** Una letra, que detrás de una barra puede ser cualquiera. */
  function una(i: number): { readonly letra: string; readonly i: number } | null {
    const conBarra = letras[i] === '\\';
    const letra = letras[conBarra ? i + 1 : i];
    return letra === undefined ? null : { letra, i: i + (conBarra ? 2 : 1) };
  }

  function corchetes(principio: number): Trozo {
    const rangos: Rango[] = [];
    let i = principio + 1;
    if (letras[i] === '^')
      return { error: 'Los corchetes con `^` aquí no valen: serían todas las demás letras.' };
    while (letras[i] !== ']') {
      const desde = una(i);
      if (desde === null) return { error: 'Falta el `]` que cierra.' };
      i = desde.i;
      const hasta = letras[i] === '-' && letras[i + 1] !== ']' ? una(i + 1) : null;
      if (hasta !== null) i = hasta.i;
      const rango: Rango = [letraDe(desde.letra), letraDe((hasta ?? desde).letra)];
      if (rango[0] > rango[1])
        return { error: `En \`${desde.letra}-${hasta?.letra ?? ''}\` la primera va detrás de la segunda.` };
      rangos.push(rango);
    }
    if (rangos.length === 0) return { error: 'Entre los corchetes no hay ninguna letra.' };
    return { e: { clase: 'letra', rangos, escrita: letras.slice(principio, i + 1).join('') }, i: i + 1 };
  }

  function atomo(i: number): Trozo {
    const letra = letras[i];
    if (letra === '(') {
      const dentro = alternativa(i + 1);
      if ('error' in dentro) return dentro;
      return letras[dentro.i] === ')'
        ? { ...dentro, i: dentro.i + 1 }
        : { error: 'Falta el `)` que cierra.' };
    }
    if (letra === '[') return corchetes(i);
    if (letra === '*' || letra === '+' || letra === '?')
      return { error: `Delante de \`${letra}\` no hay nada que repetir.` };
    const suya = una(i);
    if (suya === null) return { error: 'La expresión se acaba a medias.' };
    const punto = letraDe(suya.letra);
    return { e: { clase: 'letra', rangos: [[punto, punto]], escrita: suya.letra }, i: suya.i };
  }

  function repeticion(principio: number): Trozo {
    const primero = atomo(principio);
    if ('error' in primero) return primero;
    let { e: a, i } = primero;
    for (;;) {
      const signo = letras[i];
      if (signo === '*') a = { clase: 'repetida', a };
      else if (signo === '+') a = { clase: 'seguidas', a, b: { clase: 'repetida', a } };
      else if (signo === '?') a = { clase: 'una-u-otra', a, b: { clase: 'vacia' } };
      else return { e: a, i };
      i += 1;
    }
  }

  function secuencia(principio: number): Trozo {
    let a: Expresion = { clase: 'vacia' };
    let i = principio;
    while (i < letras.length && letras[i] !== '|' && letras[i] !== ')') {
      const b = repeticion(i);
      if ('error' in b) return b;
      a = a.clase === 'vacia' ? b.e : { clase: 'seguidas', a, b: b.e };
      ({ i } = b);
    }
    return { e: a, i };
  }

  function alternativa(principio: number): Trozo {
    let suma = secuencia(principio);
    while (!('error' in suma) && letras[suma.i] === '|') {
      const otra = secuencia(suma.i + 1);
      if ('error' in otra) return otra;
      suma = { e: { clase: 'una-u-otra', a: suma.e, b: otra.e }, i: otra.i };
    }
    return suma;
  }

  if (texto === '') return { error: 'Escribe una expresión.' };
  const todo = alternativa(0);
  if ('error' in todo) return todo;
  return todo.i < letras.length ? { error: `Sobra «${letras[todo.i] ?? ''}».` } : { expresion: todo.e };
}

/** Como se escribiría, con los paréntesis que hacen falta. */
export function escribirExpresion(e: Expresion): string {
  const entre = (otra: Expresion, cuando: readonly Expresion['clase'][]): string =>
    cuando.includes(otra.clase) ? `(${escribirExpresion(otra)})` : escribirExpresion(otra);
  /** Al lado de otra solo estorba la raya: `a?b` se lee bien sin paréntesis. */
  const alLado = (otra: Expresion): string =>
    entre(otra, otra.clase === 'una-u-otra' && otra.b.clase === 'vacia' ? [] : ['una-u-otra']);
  switch (e.clase) {
    case 'vacia':
      return '';
    case 'letra':
      return e.escrita.length === 1 && '\\()[]|*+?'.includes(e.escrita) ? `\\${e.escrita}` : e.escrita;
    case 'seguidas':
      return e.b.clase === 'repetida' && e.b.a === e.a
        ? `${entre(e.a, ['seguidas', 'una-u-otra'])}+`
        : `${alLado(e.a)}${alLado(e.b)}`;
    case 'una-u-otra':
      return e.b.clase === 'vacia'
        ? `${entre(e.a, ['seguidas', 'una-u-otra'])}?`
        : `${escribirExpresion(e.a)}|${escribirExpresion(e.b)}`;
    case 'repetida':
      return `${entre(e.a, ['seguidas', 'una-u-otra'])}*`;
  }
}
