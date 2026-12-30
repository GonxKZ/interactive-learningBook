import { describe, expect, it } from 'vitest';
import { principioDeFuncion } from './funcion.ts';

const PROGRAMA = `#include <stdio.h>
struct nodo { int valor; };

/* Un comentario con { y con } dentro. */
static struct nodo *
insertar(struct nodo *lista,
         int valor)
{
  if (valor > 0) {
    puts("} no cierra nada {");
  }
  return lista;
}

namespace cola {
int meter(int x) {
  return x;
}
}

int main(void) {
  for (int i = 0; i < 3; i++) {
    insertar(nullptr, i);
  }
}
`;
const lineaDe = (texto: string): number =>
  PROGRAMA.split('\n').findIndex((linea) => linea.includes(texto)) + 1;

describe('dónde empieza la función que hay en una línea', () => {
  it.each([
    ['la cabecera en varias líneas', 'return lista', 'static struct nodo *'],
    ['dentro de un espacio de nombres', 'return x', 'int meter'],
    ['desde dentro de un bucle', 'insertar(nullptr', 'int main'],
    ['la propia cabecera de un bucle', 'for (int i', 'int main'],
  ])('%s', (_, dentro, cabecera) => {
    expect(principioDeFuncion(PROGRAMA, lineaDe(dentro))).toBe(lineaDe(cabecera));
  });

  it('fuera de toda función, y en un lenguaje sin llaves, se queda donde está', () => {
    expect(principioDeFuncion(PROGRAMA, 2)).toBe(2);
    expect(principioDeFuncion('def f(x):\n    return x\n', 2)).toBe(2);
  });
});
