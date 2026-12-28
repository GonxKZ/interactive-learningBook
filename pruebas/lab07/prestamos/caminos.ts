/**
 * Programas al azar en los que lo difícil son los caminos: referencias que se guardan en una rama y no en la otra, que se
 * cambian en una vuelta o que se devuelven a medias. Es donde la cuenta de siempre y la de Polonius no dicen lo mismo.
 */
import { azarDe } from './generar.ts';

export const PRELUDIO_DE_CAMINOS = `fn elige<'a>(a: &'a i32, b: &'a i32) -> &'a i32 { if *a > *b { a } else { b } }
fn hueco<'a>(v: &'a mut Vec<i32>) -> &'a mut i32 { &mut v[0] }
`;

/** Una función con dos vectores y dos referencias a lo que haya en ellos. */
export function caminoAlAzar(semilla: number): string {
  const azar = azarDe(semilla);
  const elegir = <T>(cosas: readonly T[]): T => {
    const cosa = cosas[Math.floor(azar() * cosas.length)];
    if (cosa === undefined) throw new RangeError('No hay nada que elegir');
    return cosa;
  };
  const exclusivas = azar() < 0.4;
  const devuelve = azar() < 0.5;
  const cual = (): string => elegir(['a', 'b']);
  const quien = (): string => elegir(['r', 's']);
  /** Una referencia nueva, o la que tenga otra variable. */
  const referencia = (): string => {
    if (exclusivas) return elegir([() => `&mut ${cual()}[0]`, () => `hueco(${cual()})`, () => quien()])();
    return elegir([
      () => `&${cual()}[0]`,
      () => `&${cual()}[0]`,
      () => quien(),
      () => `elige(${quien()}, ${quien()})`,
    ])();
  };
  const sentencia = (hondura: number): readonly string[] => {
    const suerte = azar();
    if (suerte < 0.3) return [`${quien()} = ${referencia()};`];
    if (suerte < 0.5) return [`${cual()}.push(n);`];
    if (suerte < 0.62) return [`println!("{}", ${quien()});`];
    if (suerte < 0.7 && devuelve) return [`return ${quien()};`];
    if (suerte < 0.74) return [`println!("{}", ${cual()}.len());`];
    if (hondura === 0) return [`${cual()}.push(1);`];
    if (suerte < 0.9)
      return [
        `if n > ${Math.floor(azar() * 3)} {`,
        ...bloque(hondura - 1),
        ...(azar() < 0.7 ? ['} else {', ...bloque(hondura - 1)] : []),
        '}',
      ];
    return ['while n < 3 {', ...bloque(hondura - 1), 'n += 1;', '}'];
  };
  const bloque = (hondura: number): readonly string[] =>
    Array.from({ length: 1 + Math.floor(azar() * 3) }, () => sentencia(hondura)).flat();
  const m = exclusivas ? 'mut ' : '';
  const lineas = [
    `let mut r = &${m}a[0];`,
    ...(azar() < 0.6 ? [`let mut s = &${m}b[0];`] : ['let mut s = r;']),
    ...bloque(2),
    ...bloque(1),
    `println!("{}", ${quien()});`,
    ...(devuelve ? [exclusivas ? `&mut ${cual()}[0]` : elegir([`&${cual()}[0]`, quien()])] : []),
  ];
  const firma = devuelve
    ? `fn f<'x>(a: &'x mut Vec<i32>, b: &'x mut Vec<i32>, mut n: i32) -> &'x ${m}i32 {`
    : 'fn f(a: &mut Vec<i32>, b: &mut Vec<i32>, mut n: i32) {';
  return `${PRELUDIO_DE_CAMINOS}${firma}\n${lineas.join('\n')}\n}\n`;
}
