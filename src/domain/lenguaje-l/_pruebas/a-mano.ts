/** Ayudantes para leer trozos de L en las pruebas. */
import type { Expresion, Programa } from '../ast.ts';
import { partirEnFichas } from '../lexico.ts';
import { analizarSintaxis, type OpcionesDeSintaxis, type ResultadoSintactico } from '../sintactico.ts';

export const leer = (fuente: string, opciones?: OpcionesDeSintaxis): ResultadoSintactico =>
  analizarSintaxis(partirEnFichas(fuente), opciones);

export function programaDe(fuente: string): Programa {
  const { programa, errores } = leer(fuente);
  const [primero] = errores;
  if (primero !== undefined) throw new Error(`${primero.mensaje} En: ${fuente}`);
  return programa;
}

/** La expresión que da valor a una variable del nivel superior. */
export function expresionDe(fuente: string): Expresion {
  const [declaracion] = programaDe(`sea x = ${fuente};`).declaraciones;
  if (declaracion?.clase !== 'ligadura') throw new Error(`No es una expresión: ${fuente}`);
  return declaracion.valor;
}

/** Una expresión con todos los paréntesis a la vista, para ver qué agrupa con qué. */
export function agrupada(expresion: Expresion): string {
  switch (expresion.clase) {
    case 'entero':
      return expresion.valor.toString();
    case 'real':
    case 'texto':
    case 'bool':
      return String(expresion.valor);
    case 'identificador':
      return expresion.nombre;
    case 'unaria':
      return `(${expresion.operador} ${agrupada(expresion.operando)})`;
    case 'binaria':
      return `(${agrupada(expresion.izquierdo)} ${expresion.operador} ${agrupada(expresion.derecho)})`;
    case 'llamada':
      return `${agrupada(expresion.funcion)}(${expresion.argumentos.map(agrupada).join(', ')})`;
    case 'campo':
      return `${agrupada(expresion.objeto)}.${expresion.campo}`;
    case 'literal-estructura':
      return `${expresion.nombre}{…}`;
    case 'con':
      return `[${agrupada(expresion.base)} con …]`;
    case 'funcion-anonima':
      return 'fn';
  }
}
