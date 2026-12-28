import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ARGUMENTOS, ENTREGAS, PARAMETROS } from './estado.ts';
import type { Argumento, Parametro } from './estado.ts';
import { deducir, entregar, escribir, juntar, loQueHaceFacturar, MOLDES, seLiga } from './reglas.ts';

describe('juntar lo que trae `T` con lo que pone el parámetro', () => {
  it('con un `&` en la pareja queda `&`, y `&&` solo si lo son los dos', () => {
    const queda = (deT: 1 | 2, delMolde: 1 | 2): number =>
      juntar({ constante: false, ref: deT }, { constante: false, ref: delMolde }).ref;
    expect([queda(1, 1), queda(1, 2), queda(2, 1), queda(2, 2)]).toEqual([1, 1, 1, 2]);
  });

  it('si `T` no trae ninguna, queda la del parámetro', () => {
    expect(escribir(juntar({ constante: false, ref: 0 }, MOLDES['T&&']))).toBe('Maleta&&');
    expect(escribir(juntar({ constante: false, ref: 0 }, MOLDES['T const&']))).toBe('Maleta const&');
    expect(escribir(juntar({ constante: true, ref: 0 }, MOLDES['T&']))).toBe('Maleta const&');
  });
});

describe('`T`', () => {
  it('solo lleva un `&` si el parámetro es `T&&` y ha llegado una variable', () => {
    const conRef = ARGUMENTOS.flatMap((argumento) =>
      PARAMETROS.filter((parametro) => deducir(argumento, parametro).ref > 0).map(
        (parametro) => `${argumento} ${parametro}`,
      ),
    );
    expect(conRef).toEqual(['azul T&&', 'fija T&&']);
  });
});

// Lo que hizo el programa del ejemplo con cada maleta, cada parámetro y cada manera de entregarla.
const grabado = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/reenvio-perfecto/combinaciones/resultados.json', 'utf8')));

type Fila = readonly [parametro: string, argumento: string, ...string[]];
const filasDe = (paso: string): readonly Fila[] => {
  let parametro = '';
  return (grabado.pasos.find(({ id }) => id === paso)?.salida ?? '')
    .split('\n')
    .flatMap((renglon): Fila[] => {
      if (renglon === '') return [];
      const [argumento = '', ...resto] = renglon.split(' | ');
      if (resto.length === 0) {
        parametro = argumento;
        return [];
      }
      return [[parametro, argumento, ...resto]];
    });
};

function segunLasReglas(argumento: Argumento, parametro: Parametro): Fila {
  const t = deducir(argumento, parametro);
  const tipo = juntar(t, MOLDES[parametro]);
  if (!seLiga(argumento, parametro)) return [parametro, argumento, 'no entra'];
  const entregadas = ENTREGAS.map((manera) => {
    const entregada = entregar(manera, t, tipo);
    return entregada === null ? 'no compila' : loQueHaceFacturar(entregada);
  });
  const alEntrar =
    tipo.ref > 0 || argumento === 'temporal' ? 'nada' : argumento === 'movida' ? 'mueve' : 'copia';
  return [parametro, argumento, escribir(t), escribir(tipo), alEntrar, ...entregadas];
}

describe('las reglas, comparadas con los compiladores', () => {
  const esperadas = PARAMETROS.flatMap((parametro) =>
    ARGUMENTOS.map((argumento) => segunLasReglas(argumento, parametro)),
  );

  it.each(['gcc', 'clang'])('dicen lo mismo que hizo %s con las veinte parejas', (paso) => {
    expect(filasDe(paso)).toEqual(esperadas);
  });
});
