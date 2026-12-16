import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { analizarMarcado, aTextoPlano, escribirMarcado } from './marcado.ts';

const conMarcas = fc
  .array(fc.oneof(fc.string(), fc.constantFrom('`', '*', '**', '[[', ']]', '|', '[[abi]]', '`int`', '*ya*')))
  .map((trozos) => trozos.join(''));

describe('leyes del marcado', () => {
  test.prop([conMarcas])('escribir lo analizado devuelve el original, sea lo que sea', (fuente) => {
    expect(escribirMarcado(analizarMarcado(fuente))).toBe(fuente);
  });

  test.prop([conMarcas])('nunca produce fragmentos vacíos ni dos textos seguidos', (fuente) => {
    const fragmentos = analizarMarcado(fuente);
    fragmentos.forEach((fragmento, indice) => {
      expect(fragmento.texto).not.toBe('');
      if (fragmento.clase === 'texto') expect(fragmentos[indice + 1]?.clase).not.toBe('texto');
    });
  });

  test.prop([fc.string().filter((texto) => !/[`*[\]]/u.test(texto))])(
    'sin marcas, el texto plano es el original',
    (texto) => {
      expect(aTextoPlano(texto, (id) => id)).toBe(texto);
    },
  );
});
