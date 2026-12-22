import { describe, expect, it } from 'vitest';
import { analizar } from './analisis.ts';
import { explicarFallo } from './explicar.ts';

/** Cómo se explican los fallos de un programa. */
const explica = (...lineas: readonly string[]): readonly string[] => {
  const codigo = ['fn main() {', ...lineas, '}', 'fn junta(a: String, b: String) {}'].join('\n');
  return analizar(codigo, 'usos').fallos.map((fallo) => explicarFallo(fallo, null));
};
const S = 'let s = String::new();';

describe('usar lo que ya se ha movido', () => {
  it('si se movió antes, dice dónde', () => {
    expect(explica(S, 'drop(s);', 'drop(s);')).toEqual([
      'El valor de `s` se fue en la línea 3. Desde entonces no hay nada que usar.',
    ]);
  });

  it.each([['junta(s, s);'], ['let v = vec![s, s];'], ['drop(s); println!("{}", s);']])(
    'en %j no hay ninguna vuelta: es la misma línea',
    (linea) => {
      expect(explica(S, linea)).toEqual([
        '`s` se mueve en esta misma línea, y en ella se vuelve a usar. La segunda vez ya no tiene nada dentro.',
      ]);
    },
  );

  it('en un bucle, se la llevó la vuelta anterior', () => {
    expect(explica(S, 'while true {', 'drop(s);', '}')).toEqual([
      '`s` se mueve aquí, y si el programa vuelve a pasar por esta línea ya no tendrá nada dentro.',
    ]);
    expect(explica(S, 'while true {', 'println!("{}", s);', 'drop(s);', '}')).toEqual([
      'El valor de `s` se va en la línea 5. Si el bucle da otra vuelta, al llegar aquí ya no estará.',
    ]);
  });

  it('en una rama, puede haberse ido o no', () => {
    const HACE_FALTA = 'Basta con que haya un camino que lo deje vacío para que `rustc` no deje usarlo.';
    expect(explica(S, 'if true {', 'drop(s);', '}', 'drop(s);')).toEqual([
      `El valor de \`s\` puede haberse ido en la línea 4. ${HACE_FALTA}`,
    ]);
    const cadena = ['if 1 > 2 {', 'drop(s);', '} else if 2 > 3 {', 'drop(s);', '}'];
    expect(explica(S, ...cadena, 'drop(s);')).toEqual([
      `El valor de \`s\` puede haberse ido en la línea 4 o en la 6. ${HACE_FALTA}`,
    ]);
    const tres = ['if 3 > 4 {', 'drop(s);', '}'];
    expect(explica(S, ...cadena.slice(0, -1), '} else {', ...tres, '}', 'drop(s);')).toEqual([
      `El valor de \`s\` puede haberse ido en la línea 4, en la 6 o en la 9. ${HACE_FALTA}`,
    ]);
    const rellena = ['drop(s);', 'if true {', 's = String::new();', '}'];
    expect(explica('let mut s = String::new();', ...rellena, 'drop(s);')).toEqual([
      `El valor de \`s\` puede haberse ido en la línea 3. ${HACE_FALTA}`,
    ]);
  });

  it('si se va por todas las ramas, se ha ido', () => {
    expect(explica(S, 'if true {', 'drop(s);', '} else {', 'drop(s);', '}', 'drop(s);')).toEqual([
      'El valor de `s` se fue en la línea 4 o en la 6. Desde entonces no hay nada que usar.',
    ]);
  });
});

it('una variable sin `mut` se dice con las líneas en las que se quiere cambiar', () => {
  const V = 'let v = vec![1];';
  expect(explica(V, 'v.push(2);', 'v.push(3);')).toEqual([
    '`v` se declara aquí sin `mut`, y en las líneas 3 y 4 se quiere cambiar.',
  ]);
  expect(explica(V, 'v.push(2); v.push(3);')).toEqual([
    '`v` se declara aquí sin `mut`, y en la línea 3 se quiere cambiar.',
  ]);
});
