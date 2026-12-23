import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { compartir, esCompartido, repartir } from './compartir.ts';

const leer = (texto: string): unknown => JSON.parse(texto);
const enJson = (valor: unknown): unknown => leer(JSON.stringify(valor));

describe('escribir una ejecución sin repetir nada', () => {
  test.prop([fc.jsonValue()])('al leerla sale lo mismo, también después de pasar por la página', (valor) => {
    const escrito = compartir(enJson(valor));
    expect(repartir(escrito)).toEqual(enJson(valor));
    const enLaPagina = leer(JSON.stringify(escrito));
    if (!esCompartido(enLaPagina)) throw new TypeError('Tenía que ser una ejecución escrita');
    expect(repartir(enLaPagina)).toEqual(enJson(valor));
  });

  test.prop([fc.jsonValue()])(
    'lo que es igual se escribe una vez y al leerlo es el mismo objeto',
    (valor) => {
      const escrito = compartir({ uno: valor, envuelto: { otra: valor }, copia: structuredClone(valor) });
      const vistos = new Map<string, unknown>(Object.entries(repartir(escrito) ?? {}));
      expect(vistos.get('uno')).toBe(vistos.get('copia'));
      expect(vistos.get('envuelto')).toStrictEqual({ otra: vistos.get('uno') });
    },
  );

  it('un campo sin valor no se escribe', () => {
    expect(repartir(compartir({ a: 1, b: undefined }))).toStrictEqual({ a: 1 });
  });

  it('lo que JSON no sabe escribir es un error, no un hueco', () => {
    expect(() => compartir([() => 1])).toThrow(/no se puede escribir en JSON: function/u);
  });

  it('treinta y dos llamadas recursivas caben en unos pocos KB', () => {
    const texto = readFileSync('pruebas/visores/ejemplos/ejecuciones/recursion/ejecucion.json', 'utf8');
    const escrito = JSON.stringify(compartir(leer(texto)));
    expect(escrito.length).toBeLessThan(texto.length / 10);
  });
});
