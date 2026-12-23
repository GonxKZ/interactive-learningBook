// Funciones al azar, con saltos a cualquier parte.
import { leer, type Funcion } from './ir.ts';
import { ordenar } from './grafo.ts';
import { enSsa } from './ssa.ts';

let semilla = 1;
export function hasta(tope: number): number {
  semilla = (semilla * 48271) % 2147483647;
  return semilla % tope;
}
export const una = (de: readonly string[]): string =>
  de[hasta(de.length)] ?? '';

const VARIABLES = ['a', 'b', 'c', 'd'] as const;
const FALLAN = ['suma_e', 'resta_e', 'mul_e', 'div_e', 'mod_e'];
const NO_FALLAN = ['menor_e', 'mayor_e', 'igual_e'];
const operando = (): string =>
  una([...VARIABLES, ...VARIABLES, '0', '1', '2', '3']);

function linea(numero: number): string {
  const destino = una(VARIABLES);
  if (hasta(4) === 0) return `${destino} = copia ${operando()}`;
  if (hasta(4) === 0)
    return `${destino} = ${una(NO_FALLAN)} ${operando()}, ${operando()}`;
  const cuenta = `${una(FALLAN)} ${operando()}, ${operando()}`;
  return `${destino} = ${cuenta} @${numero}`;
}

export function funcionAlAzar(): Funcion {
  const cuantos = 3 + hasta(5);
  const otro = (): string => `b${1 + hasta(cuantos - 1)}`;
  const texto = ['f(a, b, c, d)'];
  for (let bloque = 0; bloque < cuantos; bloque += 1) {
    // Cada bloque gasta, para que ningún bucle sea eterno.
    texto.push(bloque === 0 ? 'entrada:' : `b${bloque}:`);
    texto.push(`gasta @${texto.length}`);
    for (let quedan = hasta(5); quedan > 0; quedan -= 1)
      texto.push(linea(texto.length));
    const condicion = `c${bloque}`;
    const compara = `${una(NO_FALLAN)} ${operando()}, ${operando()}`;
    if (bloque === cuantos - 1 || hasta(6) === 0)
      texto.push(`devuelve ${una(VARIABLES)}`);
    else if (hasta(3) === 0) texto.push(`salta ${otro()}`);
    else {
      texto.push(`${condicion} = ${compara}`);
      const uno = hasta(cuantos - 1);
      const cual = (uno + 1 + hasta(cuantos - 2)) % (cuantos - 1);
      texto.push(`si ${condicion}, b${uno + 1}, b${cual + 1}`);
    }
  }
  const funcion = leer(texto.join('\n'));
  const llega = ordenar(funcion.bloques);
  funcion.bloques = funcion.bloques.filter((b) =>
    llega.includes(b.nombre),
  );
  return enSsa(funcion, 'podada');
}
