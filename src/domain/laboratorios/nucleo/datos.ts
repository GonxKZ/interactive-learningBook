/**
 * Igualdad de datos planos, los que pide el ADR 0006 para la configuración, el estado y las acciones:
 * números, textos, booleanos, `null`, listas y objetos simples.
 */

function esObjetoPlano(dato: unknown): dato is Readonly<Record<string, unknown>> {
  if (typeof dato !== 'object' || dato === null || Array.isArray(dato)) return false;
  const prototipo: unknown = Object.getPrototypeOf(dato);
  return prototipo === Object.prototype || prototipo === null;
}

/**
 * Si dos datos planos son iguales: lo mismo en el mismo sitio, sin importar el orden en que se escribieron
 * las propiedades. Cada valor se compara como `Object.is`, así que `NaN` es igual a sí mismo y `0` no es
 * igual a `-0`. Lo que no es un dato plano solo es igual a sí mismo.
 */
export function mismoDato(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    // Con un bucle y no con `every`, que se salta los huecos de una lista y daría por igual lo que falta.
    for (let lugar = 0; lugar < a.length; lugar += 1) if (!mismoDato(a[lugar], b[lugar])) return false;
    return true;
  }
  if (!esObjetoPlano(a) || !esObjetoPlano(b)) return false;
  const claves = Object.keys(a);
  return (
    claves.length === Object.keys(b).length &&
    claves.every((clave) => Object.hasOwn(b, clave) && mismoDato(a[clave], b[clave]))
  );
}
