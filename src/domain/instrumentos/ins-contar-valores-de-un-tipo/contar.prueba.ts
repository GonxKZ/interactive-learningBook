import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { figuraDe } from './figura.ts';
import { leer } from './leer.ts';
import { cifrasDe, cuantos, cuenta, enCifras, escribir, porContar, valores } from './tipos.ts';
import type { Tipo } from './tipos.ts';

const tipoDe = (texto: string): Tipo => {
  const leido = leer(texto);
  if ('error' in leido) throw new Error(`${texto}: ${leido.error}`);
  return leido.tipo;
};

describe('contar', () => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ salida: z.string() })) })
    .parse(JSON.parse(readFileSync('ejemplos/teoria-de-tipos/enumerar/resultados.json', 'utf8')));
  // En el ejemplo, una función de A a B se escribe con los dos tipos en ese orden.
  const contados = (pasos[0]?.salida ?? '')
    .trimEnd()
    .split('\n')
    .map((renglon) => renglon.replace(/^function<(.*), (\w+)>/u, 'function<$2($1)>'))
    .map((renglon) => {
      const en = renglon.lastIndexOf(': ');
      return [renglon.slice(0, en), Number(renglon.slice(en + 2))] as const;
    });

  it.each(contados)('%s tiene los que se fabricaron de verdad', (texto, total) => {
    const tipo = tipoDe(texto);
    expect(Number(cuantos(tipo))).toBe(total);
    expect(new Set(valores(tipo)).size).toBe(total);
    expect(escribir(tipo)).toBe(texto);
  });

  it('se han mirado los dieciocho', () => {
    expect(contados).toHaveLength(18);
  });

  it('las dos conexiones del capítulo', () => {
    expect(cuantos(tipoDe('tuple<bool, bool, optional<Fallo>>'))).toBe(16n);
    expect(cuantos(tipoDe('variant<Parada, Conectando, Conectada, Fallo>'))).toBe(6n);
  });

  it('una suma dentro de otra dice en cuál de las dos está cada uno', () => {
    const escritos = valores(tipoDe('variant<variant<Fallo, Fallo>, optional<Fallo>, Fallo>'));
    expect(new Set(escritos).size).toBe(13);
    // El segundo de dentro, y el del `optional`, que es la segunda de fuera.
    expect(escritos).toEqual(expect.arrayContaining(['«tarda, el 2.º», el 1.º', 'tarda, el 2.º']));
  });

  it('si no hay dos iguales, no se repite el sitio', () => {
    expect(valores(tipoDe('variant<variant<monostate, monostate>, bool>'))).toEqual([
      'nada dentro, el 1.º',
      'nada dentro, el 2.º',
      'false',
      'true',
    ]);
  });

  it('los enormes se cuentan sin enseñarlos', () => {
    const tipo = tipoDe('pair<int, int>');
    expect(enCifras(cuantos(tipo))).toBe('18\u202F446\u202F744\u202F073\u202F709\u202F551\u202F616');
    expect(valores(tipo)).toEqual([]);
  });
});

describe('la cuenta', () => {
  it.each([
    ['pair<Palo, bool>', '4 · 2'],
    ['variant<Palo, bool>', '4 + 2'],
    ['optional<Palo>', '1 + 4'],
    ['function<Palo(bool)>', '4 · 4'],
    ['function<bool(optional<Palo>)>', '2 elevado a 5'],
  ])('%s', (texto, esperada) => {
    expect(cuenta(tipoDe(texto))).toBe(esperada);
  });

  it('se cuentan antes los de dentro', () => {
    expect(porContar(tipoDe('pair<variant<bool, optional<bool>>, Palo>')).map(escribir)).toEqual([
      'optional<bool>',
      'variant<bool, optional<bool>>',
      'pair<variant<bool, optional<bool>>, Palo>',
    ]);
  });
});

describe('las cifras', () => {
  it('se saben sin calcular el número', () => {
    expect(cifrasDe(tipoDe('function<bool(tuple<Palo, Palo, Palo>)>'))).toBe(20);
    expect(cuantos(tipoDe('function<bool(tuple<Palo, Palo, Palo>)>')).toString()).toHaveLength(20);
    expect(cifrasDe(tipoDe('function<monostate(bool)>'))).toBe(1);
  });
});

describe('la escena de los que sobran', () => {
  it('pregunta por 16, que son los que tiene la tupla', () => {
    expect(cuantos(tipoDe('tuple<bool, bool, optional<Fallo>>'))).toBe(16n);
  });
});

describe('la figura de un producto', () => {
  it('pone la última parte en columnas', () => {
    expect(figuraDe(tipoDe('pair<Fallo, bool>'))?.columnas).toEqual(['false', 'true']);
  });

  it('y si sus palabras son largas, en filas', () => {
    const figura = figuraDe(tipoDe('pair<bool, Fallo>'));
    expect(figura?.columnas).toEqual(['false', 'true']);
    expect(figura?.filas.map(({ rotulo }) => rotulo)).toEqual(valores(tipoDe('Fallo')));
    expect(figura?.filas[0]?.valores).toEqual(
      valores(tipoDe('pair<bool, Fallo>')).filter((_, i) => i % 3 === 0),
    );
  });
});

describe('leer', () => {
  it('los `std::` se pueden poner', () => {
    expect(escribir(tipoDe('std::pair<std::optional<bool>,Palo>'))).toBe('pair<optional<bool>, Palo>');
  });

  it.each([
    ['', 'Escribe un tipo, como `optional<bool>`.'],
    ['optional<bool', 'Falta `>`.'],
    ['optional<bool, bool>', '`optional` lleva un solo tipo.'],
    ['pair<bool>', '`pair` lleva dos tipos.'],
    ['double', 'No sé cuántos valores tiene `double`.'],
    ['bool>', 'Sobra `>`.'],
    ['pair<, bool>', 'Falta un tipo.'],
    ['bool*', 'No sé leer `*`.'],
    ['function<bool(int)>', 'Esa función tiene demasiadas entradas para contarlas aquí.'],
    [
      'function<int(tuple<Palo, Palo, Palo>)>',
      'Tiene tantos valores que el número no cabe aquí. Prueba con un tipo más pequeño.',
    ],
    [
      'function<function<int(tuple<Palo, Palo, Palo>)>(tuple<Palo, Palo, Palo>)>',
      'Tiene tantos valores que el número no cabe aquí. Prueba con un tipo más pequeño.',
    ],
  ])('«%s»', (texto, error) => {
    expect(leer(texto)).toEqual({ error });
  });
});
