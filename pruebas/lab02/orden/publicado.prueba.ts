/** Lo que permite y prohíbe el modelo, comparado con lo publicado por Sewell y otros (2010). */
import { describe, expect, it } from 'vitest';
import { finalesAlcanzables, mismoFinal } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import type { Configuracion, Valores } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import { PUBLICADAS } from './pruebas.ts';

const seLlega = (configuracion: Configuracion, final: Valores): boolean =>
  finalesAlcanzables(configuracion).some((otro) => mismoFinal(otro, final));

describe('las pruebas publicadas', () => {
  it.each(PUBLICADAS)(
    '$id ($lugar): $final, permitido: $permitido',
    ({ configuracion, final, permitido }) => {
      expect(seLlega(configuracion, final)).toBe(permitido);
    },
  );

  it('sin búferes no sale ninguno de los que se permiten solo por ellos', () => {
    for (const { configuracion, final } of PUBLICADAS) {
      expect(seLlega({ ...configuracion, modelo: 'sc' }, final)).toBe(false);
    }
  });

  it('todo lo que sale sin búferes sale también con ellos', () => {
    for (const { configuracion } of PUBLICADAS) {
      for (const final of finalesAlcanzables({ ...configuracion, modelo: 'sc' })) {
        expect(seLlega(configuracion, final)).toBe(true);
      }
    }
  });
});
