import type { Nodo } from './arbol.ts';

export type Gamma = Map<string, string>;
/** Con `true`, `si` acepta también un entero, como en C. */
export const regla = { siConEntero: false };

const NUMEROS = ['+', '-', '*', '/', '%'];
const ORDEN = ['<', '<=', '>', '>='];

// region: expresion
/** El tipo de una expresión, o `undefined` si no hay regla. */
export function tipoDe(
  { clase, texto, hijos }: Nodo,
  g: Gamma,
): string | undefined {
  if (clase === 'entero') return 'Ent';
  if (clase === 'bool') return 'Bool';
  if (clase === 'texto') return 'Texto';
  if (clase === 'nombre') return g.get(texto);
  if (clase === 'llamada') {
    const [f, dato] = hijos;
    const bien = f?.texto === 'texto' && dato && tipoDe(dato, g) === 'Ent';
    return bien ? 'Texto' : undefined;
  }
  const [a, b] = hijos.map((h) => tipoDe(h, g));
  if (clase === 'unaria')
    return a === (texto === '-' ? 'Ent' : 'Bool') ? a : undefined;
  if (a === undefined || a !== b) return undefined;
  if (NUMEROS.includes(texto)) return a === 'Ent' ? 'Ent' : undefined;
  if (ORDEN.includes(texto)) return a === 'Ent' ? 'Bool' : undefined;
  if (texto === 'y' || texto === 'o')
    return a === 'Bool' ? 'Bool' : undefined;
  return 'Bool'; // `==` y `!=`
}
// endregion

/** Si están bien unas sentencias, una detrás de otra. */
export function bienTipado(ss: Nodo[], fuera: Gamma): boolean {
  const g = new Map(fuera);
  return ss.every((s) => {
    const [a, b, c] = s.hijos;
    if (s.clase === 'vuelve') return true;
    if (s.clase === 'bloque') return bienTipado(s.hijos, g);
    if (s.clase === 'llamada')
      return (
        a?.texto === 'escribe' &&
        b !== undefined &&
        tipoDe(b, g) === 'Texto'
      );
    const tipo = a && tipoDe(a, g);
    if (tipo === undefined) return false;
    if (s.clase === 'sea' || s.clase === 'var')
      return Boolean(g.set(s.texto, tipo));
    if (s.clase === 'asigna') return g.get(s.texto) === tipo;
    if (s.clase === 'si') {
      const vale =
        tipo === 'Bool' || (regla.siConEntero && tipo === 'Ent');
      return (
        vale && [b, c].every((r) => r === undefined || bienTipado([r], g))
      );
    }
    if (b === undefined || c === undefined) return false;
    const dentro = new Map(g).set(s.texto, 'Ent');
    return (
      tipo === 'Ent' && tipoDe(b, g) === 'Ent' && bienTipado([c], dentro)
    );
  });
}
