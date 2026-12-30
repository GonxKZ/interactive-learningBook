import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { faltasDeTexto } from '#aplicacion/laboratorio/texto.ts';
import { analizarMarcado, aTextoPlano, citarCodigo, escribirMarcado } from './marcado.ts';
import type { Fragmento } from './marcado.ts';

const especiales = fc.constantFrom(
  '`',
  '*',
  '**',
  '[[',
  ']]',
  '[',
  ']',
  '|',
  '\\',
  '[[abi]]',
  '`int`',
  '*ya*',
);
const conMarcas = fc
  .array(fc.oneof(fc.string(), especiales), { maxLength: 12 })
  .map((trozos) => trozos.join(''));
const sinBordes = conMarcas.map((texto) => texto.trim()).filter((texto) => texto !== '');

const fragmento: fc.Arbitrary<Fragmento> = fc.oneof(
  fc.record({ clase: fc.constant('texto' as const), texto: conMarcas.filter((texto) => texto !== '') }),
  fc.record({
    clase: fc.constant('codigo' as const),
    texto: conMarcas.map((texto) => texto.replaceAll('`', '')).filter((texto) => texto !== ''),
  }),
  fc.record({ clase: fc.constantFrom('enfasis' as const, 'fuerza' as const), texto: sinBordes }),
  fc.record({
    clase: fc.constant('termino' as const),
    id: fc.stringMatching(/^[a-z][a-z0-9]{0,5}(-[a-z0-9]{1,5})?$/u),
    texto: fc.option(sinBordes),
  }),
);
const conEscapes = (texto: string): string => escribirMarcado([{ clase: 'texto', texto }]);

/** Dos textos seguidos son uno solo, y dos realces pegados no se distinguen: entre ellos va un texto. */
const parrafos = fc
  .array(fragmento, { maxLength: 8 })
  .map((lista) =>
    lista
      .filter(({ clase }) => clase !== 'texto')
      .flatMap((uno, indice): readonly Fragmento[] =>
        indice === 0 ? [uno] : [{ clase: 'texto', texto: ` ${lista[indice]?.texto ?? 'y'} ` }, uno],
      ),
  );

describe('leyes del marcado', () => {
  test.prop([parrafos])('leer lo escrito devuelve los mismos fragmentos, sin errores', (fragmentos) => {
    expect(analizarMarcado(escribirMarcado(fragmentos))).toEqual({ fragmentos, errores: [] });
  });

  test.prop([conMarcas])('sea lo que sea, reescribir lo leído ya no contiene errores', (fuente) => {
    const { fragmentos } = analizarMarcado(fuente);
    expect(analizarMarcado(escribirMarcado(fragmentos))).toEqual({ fragmentos, errores: [] });
  });

  test.prop([fc.stringMatching(/^[a-z0-9áñ]{1,4}$/u), sinBordes, fc.constantFrom('*', '**')])(
    'un realce pegado a una palabra nunca se da por bueno',
    (palabra, realzado, marca) => {
      const texto = conEscapes(realzado);
      for (const fuente of [`${palabra}${marca}${texto}${marca}`, `${marca}${texto}${marca}${palabra}`]) {
        expect(analizarMarcado(fuente).errores).not.toEqual([]);
      }
    },
  );

  test.prop([conMarcas], { examples: [['`('], ['(`'], ['«'], ['»`']] })(
    'lo que escribe otro se cita entero, y sus paréntesis y sus comillas no se le cuentan a la frase',
    (escrito) => {
      const citado = citarCodigo(escrito);
      expect(aTextoPlano(citado, String)).toBe(
        escrito === '' || escrito.includes('`') ? `«${escrito}»` : escrito,
      );
      expect(faltasDeTexto(`Lee ${citado} y sigue.`, 'frase')).toEqual([]);
      expect(faltasDeTexto(`Lee (${citado} y sigue.`, 'frase')).toEqual(['abre (, pero no lo cierra']);
    },
  );

  test.prop([conMarcas])('nunca produce fragmentos vacíos ni dos textos seguidos', (fuente) => {
    const { fragmentos } = analizarMarcado(fuente);
    fragmentos.forEach((uno, indice) => {
      expect(uno.texto).not.toBe('');
      if (uno.clase === 'texto') expect(fragmentos[indice + 1]?.clase).not.toBe('texto');
    });
  });

  test.prop([fc.string().filter((texto) => !/[`*[\]\\]/u.test(texto))])(
    'sin marcas, el texto plano es el original',
    (texto) => {
      expect(analizarMarcado(texto).errores).toEqual([]);
      expect(aTextoPlano(texto, (id) => id)).toBe(texto);
    },
  );
});
