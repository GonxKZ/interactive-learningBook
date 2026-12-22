import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { PAGINAS, iniciar, loQueVe, pedir, seguir } from './archivo.ts';
import type { Acceso, Estado, Paso } from './archivo.ts';
import { mesaDelArchivo } from './instrumento.ts';

const quien = fc.constantFrom<'a' | 'b'>('a', 'b');
const acceso = fc.constantFrom<Acceso>('read', 'compartida', 'privada');
const pagina = fc.integer({ min: 0, max: PAGINAS - 1 });
const valor = fc.constantFrom('X', 'Y', 'Z');

const paso: fc.Arbitrary<Paso> = fc.oneof(
  { weight: 4, arbitrary: fc.record({ tipo: fc.constant('leer' as const), quien, pagina }) },
  { weight: 6, arbitrary: fc.record({ tipo: fc.constant('escribir' as const), quien, pagina, valor }) },
  { weight: 2, arbitrary: fc.record({ tipo: fc.constant('guardar' as const), quien }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('terminar' as const), quien }) },
);

probarAccionesDelLector(
  mesaDelArchivo,
  fc.oneof(
    paso,
    fc.record({
      tipo: fc.constant('escribir' as const),
      quien,
      pagina: fc.integer({ min: -1, max: PAGINAS }),
      valor: fc.string({ maxLength: 2 }),
    }),
    fc.constant({ tipo: 'apagon' as const }),
    fc.constant({ tipo: 'seguir' as const }),
  ),
);

/** Hace un paso entero, hasta que no queda nada a medias. */
function entero(estado: Estado, que: Paso): Estado {
  let ahora = pedir(estado, que).estado;
  while (ahora.enCurso !== null) ahora = seguir(ahora).estado;
  return ahora;
}

describe('el archivo, contado de otra manera', () => {
  /**
   * El mismo reparto sin cachés ni tablas: lo que se ve en el archivo, lo que ha llegado al disco y, por
   * cada proceso con una proyección privada, las páginas en las que ha escrito.
   */
  test.prop([acceso, acceso, fc.array(paso, { maxLength: 40 })])(
    'cada proceso lee lo suyo si ha escrito en una privada, y si no, lo último que se ha escrito en el archivo',
    (a, b, pasos) => {
      const como = { a, b };
      const archivo = ['a', 'b', 'c', 'd'];
      let disco = [...archivo];
      const propias = { a: new Map<number, string>(), b: new Map<number, string>() };
      const vivos = new Set(['a', 'b']);
      let estado = iniciar({ a, b, guion: [], opciones: [] });
      for (const uno of pasos) {
        estado = entero(estado, uno);
        if (uno.tipo === 'apagon' || !vivos.has(uno.quien)) continue;
        if (uno.tipo === 'terminar') vivos.delete(uno.quien);
        if (uno.tipo === 'guardar' && como[uno.quien] !== 'privada') disco = [...archivo];
        if (uno.tipo === 'escribir') {
          if (como[uno.quien] === 'privada') propias[uno.quien].set(uno.pagina, uno.valor);
          else archivo[uno.pagina] = uno.valor;
        }
        if (uno.tipo === 'leer')
          expect(loQueVe(estado, uno.quien, uno.pagina)).toBe(
            propias[uno.quien].get(uno.pagina) ?? archivo[uno.pagina],
          );
      }
      expect(estado.disco).toEqual(disco);
    },
  );
});
