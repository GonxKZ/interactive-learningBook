import { describe, expect, it } from 'vitest';
import { arista, grafo, hito } from '#dominio/hipergrafo/_pruebas/historia.ts';
import { cadenasDelCorte } from './cadenas.ts';

describe('las cadenas del corte', () => {
  const cadenas = cadenasDelCorte(
    grafo(
      [
        hito('ms-1945-edvac', 1945),
        hito('ms-1949-edsac', 1949),
        hito('ms-1957-fortran', 1957),
        hito('ms-1960-lisp', 1960),
      ],
      [
        arista('e-001', 'ms-1945-edvac', 'ms-1949-edsac'),
        arista('e-002', 'ms-1945-edvac', 'ms-1957-fortran'),
        arista('e-003', 'ms-1957-fortran', 'ms-1960-lisp', 'historical_influence'),
      ],
    ),
  );

  it('dicen de qué problemas viene cada hito y a qué soluciones llevó el suyo', () => {
    expect(cadenas.get('ms-1945-edvac')).toEqual({
      antes: [],
      despues: ['ms-1949-edsac', 'ms-1957-fortran'],
    });
    expect(cadenas.get('ms-1957-fortran')).toEqual({ antes: ['ms-1945-edvac'], despues: [] });
  });

  it('solo siguen los vínculos de problema a solución', () => {
    expect(cadenas.get('ms-1960-lisp')).toEqual({ antes: [], despues: [] });
  });
});
