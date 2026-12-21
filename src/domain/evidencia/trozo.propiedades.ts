import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buscarTrozo, textoDeTramo } from './trozo.ts';

const caracter = fc.constantFrom('a', 'b', ' ', '\n', 'ñ', '😀', '{', 'x');
const texto = fc.array(caracter, { maxLength: 40 }).map((partes) => partes.join(''));

function contarAMano(codigo: string, trozo: string): number {
  let veces = 0;
  for (let lugar = 0; lugar + trozo.length <= codigo.length; lugar += 1) {
    if (codigo.startsWith(trozo, lugar)) veces += 1;
  }
  return veces;
}

describe('propiedades de la búsqueda de trozos', () => {
  it('cada tramo devuelve exactamente el trozo', () => {
    fc.assert(
      fc.property(texto, texto, (codigo, trozo) => {
        for (const tramo of buscarTrozo(codigo, trozo)) expect(textoDeTramo(codigo, tramo)).toBe(trozo);
      }),
    );
  });

  it('encuentra todas las apariciones de un trozo sacado del propio código', () => {
    fc.assert(
      fc.property(texto, fc.nat(), fc.nat(), (codigo, desde, largo) => {
        const inicio = codigo.length === 0 ? 0 : desde % codigo.length;
        const trozo = codigo.slice(inicio, inicio + 1 + (largo % 6));
        const esperado = trozo === '' ? 0 : contarAMano(codigo, trozo);
        expect(buscarTrozo(codigo, trozo)).toHaveLength(esperado);
      }),
    );
  });
});
