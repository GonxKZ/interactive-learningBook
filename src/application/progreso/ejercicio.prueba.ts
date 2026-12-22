import { describe, expect, it } from 'vitest';
import { loQueHizo } from './ejercicio.ts';
import type { Marca } from './progreso.ts';

const SOMBRA = 'ejercicio:ambito-y-vida/sombra' as const;

describe('lo que el lector hizo en un ejercicio', () => {
  it('nada, si no hay marcas suyas', () => {
    const marcas: readonly Marca[] = [
      { clase: 'ejercicio', elemento: 'ejercicio:ambito-y-vida/otro', resuelto: true, cuando: 1 },
      { clase: 'nota', elemento: 'ejercicio:ambito-y-vida/otro', texto: 'Otra cosa', cuando: 1 },
      { clase: 'marcador', elemento: SOMBRA, cuando: 1 },
    ];
    expect(loQueHizo(marcas, SOMBRA)).toEqual({ respuesta: '', resuelto: null });
    expect(loQueHizo([], SOMBRA)).toEqual({ respuesta: '', resuelto: null });
  });

  it('su respuesta y si le salió', () => {
    const marcas: readonly Marca[] = [
      { clase: 'nota', elemento: SOMBRA, texto: 'Está en el bloque', cuando: 1 },
      { clase: 'ejercicio', elemento: SOMBRA, resuelto: false, cuando: 2 },
    ];
    expect(loQueHizo(marcas, SOMBRA)).toEqual({ respuesta: 'Está en el bloque', resuelto: false });
    expect(loQueHizo(marcas.slice(1), SOMBRA)).toEqual({ respuesta: '', resuelto: false });
  });
});
