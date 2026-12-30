/** Lo que pierde, lo que se mueve y quién gana en la lámina es lo que ha salido al compilar los ejemplos del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conversionDe, PASOS } from '#contenido/laminas/lam-secuencia-de-conversion/montaje.ts';
import type { NombreDeConversion, Rango } from '#contenido/laminas/lam-secuencia-de-conversion/montaje.ts';

const grabado = (ejemplo: string): string =>
  readFileSync(`ejemplos/conversiones/${ejemplo}/resultados.json`, 'utf8').replaceAll('\\n', '\n');
const alFinal = (caso: string) => PASOS[caso]?.at(-1)?.eligen;
/** El valor que hay escrito en la primera ficha y en la última. */
function valores(cual: NombreDeConversion): readonly [antes: string, despues: string] {
  const [, [, antes = ''] = []] = conversionDe(cual).fichas.at(0) ?? [];
  const [, [, despues = ''] = []] = conversionDe(cual).fichas.at(-1) ?? [];
  return [antes, despues];
}

describe('lo que cambia al convertir', () => {
  it('los cuatro números que pierden algo quedan como en el programa', () => {
    const sale = (['trescientos-en-un-byte', 'un-float-justo', 'un-tres-con-nueve', 'un-bool'] as const).map(
      (cual) => valores(cual)[1],
    );
    expect(sale).toEqual(['44', '16777216', '3', 'true']);
    expect(grabado('perdidas')).toContain(`"${sale.join(' ')} `);
  });

  it('la dirección se mueve lo que mide el casco, y un puntero nulo no se mueve', () => {
    const [nave, motor] = valores('la-segunda-base').map(Number);
    expect(grabado('punteros')).toContain(`se ha movido ${String((motor ?? 0) - (nave ?? 0))} bytes`);
    expect(valores('un-puntero-nulo')).toEqual(['0', '0']);
    expect(grabado('punteros')).toContain('sigue siendo nulo: true');
  });
});

describe('a qué función se llama', () => {
  it.each([
    ['gana-la-promocion', 'promocion', 'f(int)', 'sobrecarga', '"salida": "int\n'],
    ['un-texto', 'conversion', 'anotar(bool)', 'sobrecarga', '"salida": "hecho: true\n'],
    ['dos-exactas', 'exacta', 'f(int*)', 'exactas', '"salida": "puede cambiarlo\n'],
  ] as const)('en %s gana la misma que en el programa', (caso, rango, funcion, ejemplo, sale) => {
    expect(alFinal(caso)?.gana).toBe(rango);
    expect(alFinal(caso)?.funciones[rango]).toBe(funcion);
    expect(grabado(ejemplo)).toContain(sale);
  });

  it.each([
    ['un-empate', 'sobrecarga', '‘f(long int)’ is ambiguous'],
    ['const-o-volatile', 'exactas', '‘mirar(int*)’ is ambiguous'],
  ] as const)('en %s hay un empate, y el programa no compila', (caso, ejemplo, dice) => {
    expect(alFinal(caso)?.gana).toBe('empate');
    expect(grabado(ejemplo)).toContain(dice);
  });

  it('no gana nunca una función que tenga otra en un peldaño mejor', () => {
    const deMejorAPeor = [
      'exacta',
      'promocion',
      'conversion',
      'usuario',
      'puntos',
    ] as const satisfies readonly Rango[];
    const acabados = Object.values(PASOS).flatMap((pasos) => {
      const eligen = pasos.at(-1)?.eligen;
      return eligen?.gana === undefined ? [] : [eligen];
    });
    expect(acabados).toHaveLength(7);
    for (const { funciones, gana } of acabados) {
      const mejor = deMejorAPeor.find((rango) => funciones[rango] !== undefined);
      if (gana !== 'empate') expect(mejor).toBe(gana);
    }
  });
});
