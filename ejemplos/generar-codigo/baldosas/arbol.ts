// Un árbol de cuentas, leído de un texto como `suma(a, mul(b, 8))`.
export type Arbol = { nombre: string; hijos: Arbol[] };

export function leer(texto: string): Arbol {
  const piezas = texto.match(/[^\s(),]+|[(),]/g) ?? [];
  const lee = (): Arbol => {
    const nombre = piezas.shift() ?? '';
    const hijos: Arbol[] = [];
    if (piezas[0] !== '(') return { nombre, hijos };
    while (piezas.shift() !== ')') hijos.push(lee());
    return { nombre, hijos };
  };
  return lee();
}

export const escribir = ({ nombre, hijos }: Arbol): string =>
  hijos.length === 0
    ? nombre
    : `${nombre}(${hijos.map(escribir).join(', ')})`;
