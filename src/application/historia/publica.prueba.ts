import { describe, expect, it } from 'vitest';
import { arista, grafo, hito } from '#dominio/hipergrafo/_pruebas/historia.ts';
import type { Hiperarista, Ruta } from '#dominio/hipergrafo/hipergrafo.ts';
import { obra } from '../biblioteca/_pruebas/obras.ts';
import { historiaPublica } from './publica.ts';

const tema: Hiperarista = {
  id: 'he-todo',
  titulo: 'Todo',
  tema: 'apunte -> del tema',
  aniosDeSusFuentes: { desde: 1960, hasta: 2026 },
  carpetas: [],
  recursos: [],
  hitos: ['ms-1960-lisp', 'ms-2026-encargo'],
};
const ruta: Ruta = {
  id: 'track-01',
  titulo: 'Ruta 1',
  direccion: 'ascendente',
  nivel: 'De introductorio a avanzado',
  descripcion: 'apunte de la ruta',
  carpetas: [],
  recursos: [],
};
const BIBLIOTECA = {
  recursos: new Map(
    [
      obra({ id: 'encargo', anio: 2026, acceso: 'documento-de-origen' }),
      obra({ id: 'lisp', anio: 1960 }),
      obra({ id: 'cpp', anio: 2026 }),
    ].map((una) => [una.id, una]),
  ),
  hipergrafo: {
    ...grafo(
      [
        { ...hito('ms-1960-lisp', 1960), recursos: ['lisp'] },
        { ...hito('ms-2026-encargo', 2026), recursos: ['encargo'] },
        { ...hito('ms-2026-cpp', 2026), recursos: ['encargo', 'cpp'] },
        hito('ms-2020-sin-obras', 2020),
      ],
      [
        arista('e-001', 'ms-1960-lisp', 'ms-2026-cpp', 'problem_to_solution', 'apunte -> del vínculo'),
        arista('e-002', 'ms-1960-lisp', 'ms-2026-encargo'),
        arista('e-003', 'ms-2026-encargo', 'ms-2026-cpp'),
        arista('e-004', '01_fundamentos_calculo_y_maquina', '02_cpu_caches_y_transferencia', 'prerequisite'),
      ],
    ),
    hiperaristas: [tema],
    rutas: [ruta],
  },
};

describe('la historia que se publica', () => {
  it('no lleva los hitos que solo cuentan los documentos de origen, ni sus vínculos', () => {
    const { hitos, aristas, hiperaristas } = historiaPublica(BIBLIOTECA, {});
    expect(hitos.map(({ id }) => id)).toEqual(['ms-1960-lisp', 'ms-2026-cpp', 'ms-2020-sin-obras']);
    expect(aristas.map(({ id }) => id)).toEqual(['e-001', 'e-004']);
    expect(hiperaristas.map((uno) => uno.hitos)).toEqual([['ms-1960-lisp']]);
  });

  it('pone los textos escritos para el lector y deja los demás como están', () => {
    const conTextos = historiaPublica(BIBLIOTECA, {
      'ms-1960-lisp': 'Lisp',
      'e-001': 'C++ usa la idea.',
      'he-todo': 'De qué va.',
      'track-01': 'Por dónde pasa.',
    });
    expect(conTextos.hitos.map(({ titulo }) => titulo)).toEqual([
      'Lisp',
      'Título de ms-2026-cpp',
      'Título de ms-2020-sin-obras',
    ]);
    expect(conTextos.aristas[0]?.porQue).toBe('C++ usa la idea.');
    expect(conTextos.hiperaristas[0]?.tema).toBe('De qué va.');
    expect(conTextos.rutas[0]?.descripcion).toBe('Por dónde pasa.');
    const sinTextos = historiaPublica(BIBLIOTECA, {});
    expect(sinTextos.aristas[0]?.porQue).toBe('apunte -> del vínculo');
    expect(sinTextos.hiperaristas[0]?.tema).toBe('apunte -> del tema');
    expect(sinTextos.rutas[0]?.descripcion).toBe('apunte de la ruta');
  });
});
