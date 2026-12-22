import { describe, expect, it } from 'vitest';
import { prepararMotor } from '../../src/application/busqueda/motor.ts';
import { nombrarLibro } from '../../src/application/busqueda/nombrados.ts';
import { CONSULTAS } from './consultas.ts';
import { libroReal } from './libro-real.ts';

const motor = prepararMotor(nombrarLibro(libroReal()));
const primero = (texto: string): string | undefined =>
  motor.buscar({ texto, clases: [], maximo: 1 })[0]?.elemento;

describe('la batería de consultas sobre el libro real', () => {
  it('tiene al menos ochenta consultas, en español y en inglés', () => {
    expect(CONSULTAS.length).toBeGreaterThanOrEqual(80);
  });

  it.each(CONSULTAS)('«%s» lleva primero a %s', (texto, esperado) => {
    expect(primero(texto)).toBe(esperado);
  });

  it.each(CONSULTAS)('un espacio al final de «%s» no mueve %s del primer puesto', (texto, esperado) => {
    expect(primero(`${texto} `)).toBe(esperado);
  });

  it('al escribir letra a letra, al menos el 90 % de las consultas no dejan el primer puesto una vez llegan', () => {
    // Algunos prefijos cortos coinciden exactamente con otro elemento del libro antes de terminar de
    // escribir (p. ej. «use» con `termino:metodo-use` camino de «use after free», o «relojes lógico»
    // con `termino:reloj-hibrido-logico`). El resto no baila ni una sola pulsación.
    const estables = CONSULTAS.filter(([texto, esperado]) => {
      let llegado = false;
      for (let largo = 1; largo <= texto.length; largo += 1) {
        const arriba = primero(texto.slice(0, largo)) === esperado;
        if (llegado && !arriba) return false;
        llegado ||= arriba;
      }
      return llegado;
    });
    expect(estables.length).toBeGreaterThanOrEqual(Math.ceil(CONSULTAS.length * 0.9));
  });
});
