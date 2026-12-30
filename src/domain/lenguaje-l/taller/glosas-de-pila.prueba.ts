import { describe, expect, it } from 'vitest';
import { glosarPila } from './glosas-de-pila.ts';

describe('lo que hace una instrucción de la máquina de pila', () => {
  it.each([
    ['LLAMA', '0', 'Llama a la función que hay encima de la pila.'],
    ['LLAMA', '1', 'Llama a la función que hay debajo de su argumento.'],
    ['LLAMA', '2', 'Llama a la función que hay debajo de sus 2 argumentos.'],
    ['CONST', '"hola a todos"', 'Pone `"hola a todos"` en la pila.'],
    ['LOCAL_CARGA', 'n', 'Copia encima de la pila lo que vale `n`.'],
    // Esta la pone el compilador en un `para`, y no se llama de ninguna manera en el programa.
    ['LOCAL_CARGA', 'el contador del bucle', 'Copia encima de la pila lo que vale el contador del bucle.'],
  ] as const)('%s %s', (nombre, operando, glosa) => {
    expect(glosarPila(nombre, [operando])).toBe(glosa);
  });
});
