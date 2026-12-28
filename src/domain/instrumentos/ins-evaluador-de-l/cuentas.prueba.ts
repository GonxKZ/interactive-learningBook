/** Las tres maneras tienen que dar lo mismo, y meter una cuenta donde había un número tiene que dejar un array bien hecho. */
import { describe, expect, it } from 'vitest';
import {
  arbolDe,
  comoMucho,
  CUALES,
  elQueLoTenia,
  enElArbol,
  escrita,
  ladosDe,
  loQueCuestaCambiar,
  loQueLePasa,
  MANERAS,
  momentoDe,
  ocupa,
  pasosDe,
  valoresDe,
} from './cuentas.ts';
import type { Cuenta } from './cuentas.ts';

const TODAS: readonly Cuenta[] = CUALES.flatMap((cual) => [
  { cual, cambiada: false },
  { cual, cambiada: true },
]);
const comoSeLlama = ({ cual, cambiada }: Cuenta): string => `${cual}${cambiada ? ', con dos nodos más' : ''}`;

describe.each(TODAS.map((cuenta) => [comoSeLlama(cuenta), cuenta] as const))('%s', (_, cuenta) => {
  const arbol = arbolDe(cuenta);

  it('los dos lados de un signo están delante de él, y cada nodo es lado de uno solo', () => {
    const usados = arbol.flatMap((__, sitio) => {
      const lados = ladosDe(arbol, sitio) ?? [];
      for (const lado of lados) expect(lado).toBeLessThan(sitio);
      return lados;
    });
    expect([...usados].sort((a, b) => a - b)).toEqual(arbol.slice(1).map((__, sitio) => sitio));
  });

  it.each(MANERAS)('%s: al acabar están todos hechos y los signos se hacen en el mismo orden', (manera) => {
    const pasos = pasosDe(manera, arbol);
    const { hechos } = momentoDe(manera, arbol, pasos.length);
    expect(hechos).toEqual(arbol.map((__, sitio) => sitio));
  });

  it('con objetos no queda nadie esperando al final, y en la pila queda solo el resultado', () => {
    const alFinal = (manera: 'objetos' | 'ordenes') =>
      momentoDe(manera, arbol, pasosDe(manera, arbol).length).pendientes;
    expect(alFinal('objetos')).toEqual([]);
    expect(alFinal('ordenes')).toEqual([arbol.length - 1]);
  });

  it('en el árbol no hay dos nodos en la misma columna, y cada signo tiene uno a cada lado', () => {
    const lugares = enElArbol(arbol);
    expect(lugares.map(({ columna }) => columna).sort((a, b) => a - b)).toEqual(
      arbol.map((__, sitio) => sitio),
    );
    arbol.forEach((__, sitio) => {
      const [a, b] = ladosDe(arbol, sitio) ?? [];
      if (a === undefined || b === undefined) return;
      const aqui = lugares[sitio]?.columna ?? NaN;
      expect(lugares[a]?.columna).toBeLessThan(aqui);
      expect(lugares[b]?.columna).toBeGreaterThan(aqui);
    });
  });
});

it('la cuenta escrita dice lo mismo que el árbol', () => {
  expect(TODAS.map((cuenta) => escrita(arbolDe(cuenta)))).toEqual([
    '(1 + 2) * (3 − 4)',
    '(1 + 2 * 5) * (3 − 4)',
    '1 + 1 + 1 + 1',
    '1 + 1 * 5 + 1 + 1',
    '1 + (1 + (1 + 1))',
    '1 + (1 * 5 + (1 + 1))',
  ]);
  expect(TODAS.map((cuenta) => valoresDe(arbolDe(cuenta)).at(-1))).toEqual([-3, -11, 4, 8, 4, 8]);
});

describe('lo que hay que recordar', () => {
  const alMaximo = (manera: 'objetos' | 'array' | 'ordenes') =>
    CUALES.map((cual) => {
      const arbol = arbolDe({ cual, cambiada: false });
      return comoMucho(manera, arbol, pasosDe(manera, arbol).length);
    });

  it('las llamadas que esperan son tantas como signos hay hasta lo más hondo, se incline a donde se incline', () => {
    expect(alMaximo('objetos')).toEqual([2, 3, 3]);
  });
  it('la pila solo crece si la cuenta se inclina a la derecha', () => {
    expect(alMaximo('ordenes')).toEqual([3, 2, 4]);
  });
  it('en el array se guardan todos', () => {
    expect(alMaximo('array')).toEqual([7, 7, 7]);
  });
});

describe('cambiar un número por una cuenta', () => {
  it.each(CUALES)(
    '%s: con objetos hay una dirección que cambiar, y es la del signo que tenía el número',
    (cual) => {
      const antes = arbolDe({ cual, cambiada: false });
      const quien = antes.findIndex((_, sitio) => ladosDe(antes, sitio)?.includes(1));
      expect(elQueLoTenia({ cual, cambiada: true })).toBe(quien + 2);
    },
  );
  it.each(CUALES)(
    '%s: en el array se corren los de detrás, y hay que corregir los sitios que se han movido',
    (cual) => {
      const [antes, ahora] = [arbolDe({ cual, cambiada: false }), arbolDe({ cual, cambiada: true })];
      const corridos = ahora.filter(
        (_, sitio) => loQueLePasa('array', { cual, cambiada: true }, sitio) === 'corrido',
      );
      const corregidos = antes
        .slice(2)
        .filter((nodo, i) => nodo.clase === 'signo' && ladosDe(ahora, i + 4)?.[0] !== nodo.izquierda);
      expect(loQueCuestaCambiar(cual)).toEqual({
        nodos: corridos.length,
        sitios: corregidos.length,
        bytes: ocupa('ordenes', corridos).bytes,
      });
    },
  );
  it('con objetos no se mueve ninguno', () => {
    const cuenta: Cuenta = { cual: 'repartida', cambiada: true };
    expect(arbolDe(cuenta).map((_, sitio) => loQueLePasa('objetos', cuenta, sitio))).toEqual([
      null,
      null,
      'nuevo',
      'nuevo',
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});
