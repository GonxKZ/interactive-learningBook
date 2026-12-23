// Funciones al azar, con saltos a cualquier parte.
import { leer, type Funcion } from './ir.ts';
import { alcanzables } from './resuelve.ts';

let semilla = 1;
export function hasta(tope: number): number {
  semilla = (semilla * 48271) % 2147483647;
  return semilla % tope;
}
const una = (de: readonly string[]): string => de[hasta(de.length)] ?? '';

export const VARIABLES = ['a', 'b', 'c', 'd'] as const;
const operando = (): string => una([...VARIABLES, ...VARIABLES, '1', '2']);

function linea(): string {
  const operacion = una(['suma_e', 'resta_e', 'mul_e', 'menor_e']);
  const cuenta = `${operacion} ${operando()}, ${operando()}`;
  const hace = hasta(3) === 0 ? `copia ${operando()}` : cuenta;
  return `${una(VARIABLES)} = ${hace}`;
}

export function funcionAlAzar(): Funcion {
  const bloques = 3 + hasta(4);
  const otro = (): string => `b${1 + hasta(bloques - 1)}`;
  const texto = ['f(a, b, c, d)'];
  for (let bloque = 0; bloque < bloques; bloque += 1) {
    texto.push(bloque === 0 ? 'entrada:' : `b${bloque}:`);
    for (let quedan = hasta(4); quedan > 0; quedan -= 1)
      texto.push(linea());
    if (bloque === bloques - 1 || hasta(6) === 0)
      texto.push(`devuelve ${una(VARIABLES)}`);
    else if (hasta(3) === 0) texto.push(`salta ${otro()}`);
    else texto.push(`si ${una(VARIABLES)}, ${otro()}, ${otro()}`);
  }
  return alcanzables(leer(texto.join('\n')));
}
