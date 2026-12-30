/** Los tipos, los valores y los errores que cuenta `lam-unificacion-paso-a-paso` son los que da el algoritmo W. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-unificacion-paso-a-paso/lamina.ts';
import { RELATOS } from '#contenido/laminas/lam-unificacion-paso-a-paso/relatos.ts';
import { ejecutar } from '#dominio/instrumentos/ins-algoritmo-w/ejecuta.ts';
import { leer } from '#dominio/instrumentos/ins-algoritmo-w/programa.ts';
import { comoEnMl, escribirTipo, sueltas } from '#dominio/instrumentos/ins-algoritmo-w/tipos.ts';
import { recorrer } from '#dominio/instrumentos/ins-algoritmo-w/traza.ts';

/** Todo lo que se lee en la lámina, seguido. */
const LO_QUE_SE_LEE = JSON.stringify([RELATOS, lamina.recorridos]);
const COMPUESTA = '(fn f => fn g => fn x => f (g x))';
const [SUMA_1, PAREJA] = ['(fn n => n + 1)', '(fn n => (n, n))'];

function arbolDe(programa: string) {
  const lectura = leer(programa);
  if (!lectura.bien) throw new Error(`No se lee: ${programa}`);
  return lectura.arbol;
}

/** El tipo de un programa, o los dos que no han podido ser el mismo. */
function tipoDe(programa: string): string | null {
  const ultimo = recorrer(arbolDe(programa), true).at(-1);
  return ultimo?.tipo === 'acaba' ? escribirTipo(ultimo.suyo, comoEnMl(sueltas(ultimo.suyo, []))) : null;
}

describe('los tipos que se citan', () => {
  it.each([
    ["('a -> 'b) -> ('c -> 'a) -> 'c -> 'b", COMPUESTA],
    ["('a -> int) -> 'a -> int", `${COMPUESTA} ${SUMA_1}`],
    ["('a -> int) -> ('b -> 'a) -> 'b -> int", 'fn f => fn g => fn x => f (g x) + 1'],
    ["('a -> 'b) -> ('b -> 'c) -> 'a -> 'c", 'fn f => fn g => fn x => g (f x)'],
    ["('a -> 'b -> 'c) -> 'a -> 'b -> 'c", 'fn f => fn g => fn x => f g x'],
    ["('a -> 'b) -> 'a -> 'b", 'fn g => fn x => g x'],
    ["('a -> 'b) -> (int -> 'a) -> 'b", 'fn f => fn g => f (g 3)'],
    ["'a -> 'a", 'fn x => x'],
  ])('%s', (tipo, programa) => {
    expect(tipoDe(programa)).toBe(tipo);
    expect(LO_QUE_SE_LEE.includes(`\`${tipo}\``)).toBe(true);
  });

  it('a la que se pasa dos veces le queda lo que recibe y devuelve', () => {
    expect(tipoDe(`fn h => ${COMPUESTA} h h`)).toBe("('a -> 'a) -> 'a -> 'a");
  });

  it('si al resultado se le suma el dato, los dos son enteros', () => {
    expect(tipoDe('fn f => fn g => fn x => f (g x) + x')).toBe("('a -> int) -> (int -> 'a) -> int -> int");
  });
});

describe('las dos funciones, en un orden y en el otro', () => {
  it('primero sumar y luego hacer la pareja', () => {
    expect(tipoDe(`${COMPUESTA} ${PAREJA} ${SUMA_1}`)).toBe('int -> int * int');
    expect(ejecutar(arbolDe(`${COMPUESTA} ${PAREJA} ${SUMA_1} 4`))).toEqual({
      clase: 'bien',
      escribe: '(5, 5)',
    });
  });

  it('al revés no hay tipo, y sin mirarlo sale mal con el 4', () => {
    const alReves = `${COMPUESTA} ${SUMA_1} ${PAREJA} 4`;
    expect(tipoDe(alReves)).toBeNull();
    const resultado = ejecutar(arbolDe(alReves));
    expect(resultado).toEqual({ clase: 'mal', motivo: 'se ha sumado (4, 4), que no es un entero' });
    expect(LO_QUE_SE_LEE.includes('«se ha sumado (4, 4), que no es un entero»')).toBe(true);
  });
});

it.each(['fn x => x x', 'fn f => (f 1, f true)'])('%s no tiene tipo', (programa) => {
  expect(tipoDe(programa)).toBeNull();
});
