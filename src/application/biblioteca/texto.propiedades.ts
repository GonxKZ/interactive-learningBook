import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { coincide, palabrasDe, plegar } from './texto.ts';

/** Texto como el del catálogo: letras latinas con y sin tildes, cifras, signos y espacios. */
const letras = Array.from('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ');
const conTilde = Array.from('áéíóúÁÉÍÓÚàèìòùäëïöüÄÖÜñÑçÇøØłŁæÆœŒßåÅčšžČŠŽățńýê');
const signos = Array.from("0123456789 .,:;+-–—’'()/");
const catalogo = fc
  .array(fc.constantFrom(...letras, ...conTilde, ...signos), { maxLength: 60 })
  .map((caracteres) => caracteres.join(''));

describe('leyes del plegado', () => {
  test.prop([catalogo])('plegar dos veces es plegar una', (texto) => {
    expect(plegar(plegar(texto))).toBe(plegar(texto));
  });

  test.prop([catalogo])('no distingue mayúsculas', (texto) => {
    expect(plegar(texto.toUpperCase())).toBe(plegar(texto.toLowerCase()));
  });

  test.prop([catalogo])('no deja tildes, mayúsculas ni blancos dobles', (texto) => {
    const plegado = plegar(texto);
    expect(plegado).not.toMatch(/\p{M}|\p{Lu}| {2}|^ | $/u);
  });

  test.prop([catalogo, catalogo, catalogo])(
    'cualquier trozo de una palabra se encuentra en el texto que la contiene',
    (antes, palabra, despues) => {
      const texto = plegar(`${antes} ${palabra} ${despues}`);
      for (const trozo of palabrasDe(palabra)) expect(coincide([trozo], texto)).toBe(true);
    },
  );

  test.prop([catalogo, fc.array(catalogo, { maxLength: 4 })])(
    'añadir palabras a una búsqueda nunca encuentra más',
    (texto, busqueda) => {
      const plegado = plegar(texto);
      const palabras = busqueda.flatMap(palabrasDe);
      if (coincide(palabras, plegado)) {
        for (let cuantas = 0; cuantas <= palabras.length; cuantas += 1) {
          expect(coincide(palabras.slice(0, cuantas), plegado)).toBe(true);
        }
      }
    },
  );
});
