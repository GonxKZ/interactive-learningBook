import { describe, expect, it } from 'vitest';
import { leerPrograma } from '#dominio/laboratorios/lab07/prestamos/leer.ts';
import { carrilesDe, cuantosCarriles } from './carriles.ts';
import type { Celda, Renglon } from './carriles.ts';
import { ejecutar } from './ejecutar.ts';

function dibujar(codigo: string, dados = Infinity): readonly Renglon[] {
  const programa = leerPrograma(codigo);
  if ('porque' in programa) throw new Error(programa.porque);
  return carrilesDe(ejecutar(programa), dados, programa.funciones);
}
/** «a:nada>suya "sol"», «a:suya>nada ✕1». */
const decir = ({ variable, viene, sigue, llega, sale, destruye }: Celda): string =>
  [
    `${variable.nombre}:${viene}>${sigue}`,
    ...(llega === null ? [] : [llega.dice]),
    ...(sale ? ['sale'] : []),
    ...destruye.map(({ orden }) => `✕${orden}`),
  ].join(' ');
const enTexto = (renglones: readonly Renglon[]): readonly string[] =>
  renglones.map(
    ({ linea, celdas, pasa, deAntes }) =>
      `${linea}${deAntes ? ' (antes)' : ''} ${celdas.map(decir).join(' | ')}${pasa.map(({ de, a }) => ` [${de}→${a}]`).join('')}`,
  );
const enMain = (...lineas: readonly string[]): string => ['fn main() {', ...lineas, '}'].join('\n');

describe('los carriles', () => {
  it('dos variables se destruyen al revés de como se declaran, y en la misma línea', () => {
    const codigo = enMain('let a = String::from("sol");', 'let b = String::from("mar");');
    expect(enTexto(dibujar(codigo))).toEqual([
      '2 a:nada>suya "sol"',
      '3 a:suya>suya | b:nada>suya "mar"',
      '4 a:suya>nada ✕2 | b:suya>nada ✕1',
    ]);
  });
  it('al mover, el valor cambia de carril y deja el suyo vacío', () => {
    const codigo = enMain('let a = String::from("sol");', 'let b = a;');
    expect(enTexto(dibujar(codigo)).slice(1)).toEqual([
      '3 a:suya>vacia | b:nada>suya "sol" [0→1]',
      '4 a:vacia>nada | b:suya>nada ✕1',
    ]);
  });
  it('lo que se entrega a una función sale de la línea que llama y aparece en la primera de la otra', () => {
    const codigo = `fn pasar(t: String) -> String {
t
}
${enMain('let a = String::from("sol");', 'let b = pasar(a);')}`;
    expect(enTexto(dibujar(codigo, 3))).toContain('6 a:suya>vacia sale');
    expect(enTexto(dibujar(codigo))).toEqual([
      '1 t:nada>suya "sol"',
      '2 t:suya>vacia sale',
      '3 t:vacia>nada',
      '5 a:nada>suya "sol"',
      '6 a:suya>vacia sale | b:nada>suya "sol"',
      '7 a:vacia>nada | b:suya>nada ✕1',
    ]);
  });
  it('por una rama en la que no se entra se pasa sin cambiar nada', () => {
    const codigo = enMain('let n = 1;', 'let a = String::from("sol");', 'if n > 2 {', 'drop(a);', '}', 'n;');
    expect(enTexto(dibujar(codigo))).toEqual([
      '2 n:nada>copia 1',
      '3 n:copia>copia | a:nada>suya "sol"',
      '4 n:copia>copia | a:suya>suya',
      '5 n:copia>copia | a:suya>suya',
      '6 n:copia>copia | a:suya>suya',
      '7 n:copia>copia | a:suya>suya',
      '8 n:copia>nada | a:suya>nada ✕1',
    ]);
  });
  it('en la segunda vuelta, lo de más abajo es de la anterior', () => {
    const codigo = enMain('let mut n = 0;', 'while n < 2 {', 'let a = String::from("sol");', 'n += 1;', '}');
    const renglones = enTexto(dibujar(codigo, 6));
    expect(renglones[1]).toBe('3 n:copia>copia');
    expect(renglones.slice(2)).toEqual([
      '4 (antes) n:copia>copia | a:nada>suya "sol"',
      '5 (antes) n:copia>copia | a:suya>suya',
      '6 (antes) n:copia>copia | a:suya>nada ✕1',
    ]);
  });
  it('al asignar se destruye lo que había, y el carril sigue con lo nuevo', () => {
    const codigo = enMain('let mut a = String::from("sol");', 'a = String::from("mar");');
    expect(enTexto(dibujar(codigo))[1]).toBe('3 a:suya>suya "mar" ✕1');
  });
  it('los carriles que hacen falta no cambian de un paso a otro', () => {
    const programa = leerPrograma(enMain('let a = 1;', '{', 'let b = 2;', '}', 'let c = 3;'));
    if ('porque' in programa) throw new Error(programa.porque);
    expect(cuantosCarriles(ejecutar(programa))).toBe(2);
  });
});
