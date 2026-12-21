import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { parecido } from './parecido.ts';

const nombre = fc.stringMatching(/^[a-z]{4,12}(?:-[a-z]{2,8}){0,2}$/u);

describe('parecido', () => {
  test.prop([nombre, fc.array(nombre, { maxLength: 8 })])(
    'el nombre bien escrito se encuentra siempre, aunque haya otros que se le parezcan',
    (bueno, otros) => {
      expect(parecido(bueno.toUpperCase(), [...otros, bueno])).toBe(bueno);
    },
  );

  test.prop([nombre, fc.nat(), fc.constantFrom('quitar', 'poner', 'cambiar', 'girar')])(
    'con una sola errata se encuentra',
    (bueno, sitio, errata) => {
      const letras = Array.from(bueno);
      const donde = sitio % letras.length;
      if (errata === 'quitar') letras.splice(donde, 1);
      else if (errata === 'girar') letras.splice(donde, 2, ...letras.slice(donde, donde + 2).reverse());
      else letras.splice(donde, errata === 'cambiar' ? 1 : 0, '0');
      fc.pre(letras.length >= 4);
      expect(parecido(letras.join(''), [bueno])).toBe(bueno);
    },
  );

  test.prop([nombre, fc.uniqueArray(nombre, { maxLength: 8 })])(
    'el consejo es uno de los candidatos y no depende de su orden',
    (malo, candidatos) => {
      const consejo = parecido(malo, candidatos);
      expect(consejo === null || candidatos.includes(consejo)).toBe(true);
      expect(parecido(malo, [...candidatos].reverse())).toBe(consejo);
    },
  );
});
