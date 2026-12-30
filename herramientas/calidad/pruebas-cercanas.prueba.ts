import { describe, expect, it } from 'vitest';
import { ARNES_DE_LAS_MESAS, pruebasCercanas } from './pruebas-cercanas.ts';

const IMPORTA: Readonly<Record<string, readonly string[]>> = {
  'src/domain/texto/numeros.prueba.ts': ['src/domain/texto/numeros.ts'],
  'src/domain/texto/_pruebas/cifras.propiedades.ts': [],
  'src/domain/textos/otro.prueba.ts': [],
  'pruebas/editorial/cifras.prueba.ts': ['src/domain/texto/numeros.ts'],
  'src/ui/lejos.prueba.ts': ['src/ui/lejos.ts'],
  [ARNES_DE_LAS_MESAS]: ['src/ui/laboratorio/registro.ts'],
};
const cercanas = (mutados: readonly string[], mesas: readonly string[] = []): readonly string[] =>
  pruebasCercanas(mutados, mesas, Object.keys(IMPORTA), (ruta) => IMPORTA[ruta] ?? []);

describe('con qué pruebas se mide la mutación', () => {
  it('las de su carpeta y las que lo importan, y ninguna más', () => {
    expect(cercanas(['src/domain/texto/numeros.ts'])).toEqual([
      'pruebas/editorial/cifras.prueba.ts',
      'src/domain/texto/_pruebas/cifras.propiedades.ts',
      'src/domain/texto/numeros.prueba.ts',
    ]);
  });

  it('el arnés de las mesas, solo si son pocas', () => {
    expect(cercanas(['src/domain/x/motor.ts'], ['lab02/canal'])).toEqual([ARNES_DE_LAS_MESAS]);
    expect(cercanas(['src/domain/x/motor.ts'], ['a', 'b', 'c', 'd'])).toEqual([]);
    expect(cercanas(['src/domain/x/motor.ts'])).toEqual([]);
  });
});
