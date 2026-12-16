import { describe, expect, it } from 'vitest';
import { archivosQueMutar, porDebajo, puntuar } from './puntuacion.ts';

const mutantes = (estados: Readonly<Record<string, number>>) => ({
  mutants: Object.entries(estados).flatMap(([status, cuantos]) =>
    Array.from({ length: cuantos }, () => ({ status })),
  ),
});

describe('puntuación de mutación', () => {
  it('cada archivo responde de lo suyo', () => {
    const puntuaciones = puntuar({
      files: {
        'b.ts': mutantes({ Killed: 9, Timeout: 1 }),
        'a.ts': mutantes({ Killed: 2, Survived: 1, NoCoverage: 1, CompileError: 7 }),
        'tipos.ts': mutantes({}),
      },
    });
    expect(puntuaciones).toEqual([
      { archivo: 'a.ts', detectados: 2, total: 4, porcentaje: 50 },
      { archivo: 'b.ts', detectados: 10, total: 10, porcentaje: 100 },
      { archivo: 'tipos.ts', detectados: 0, total: 0, porcentaje: 100 },
    ]);
    expect(porDebajo(puntuaciones, 75).map(({ archivo }) => archivo)).toEqual(['a.ts']);
    expect(porDebajo(puntuaciones, 50)).toEqual([]);
  });

  it('mandar ignorar los mutantes no es haberlos detectado', () => {
    const [callado] = puntuar({ files: { 'callado.ts': mutantes({ Ignored: 8 }) } });
    expect(callado).toEqual({ archivo: 'callado.ts', detectados: 0, total: 8, porcentaje: 0 });
  });
});

describe('qué mutar', () => {
  const existentes = [
    'src/domain/texto/marcado.ts',
    'src/domain/texto/marcado.prueba.ts',
    'src/domain/curriculo/capitulo.ts',
    'src/domain/curriculo/lectura.ts',
    'src/domain/curriculo/_pruebas/plan.ts',
    'src/application/direcciones.ts',
    'src/ui/movimiento/movil.ts',
    'README.md',
  ];

  it('los módulos de lógica que cambian', () => {
    expect(
      archivosQueMutar(
        [
          'src/domain/texto/marcado.ts',
          'src/application/direcciones.ts',
          'src/ui/movimiento/movil.ts',
          'README.md',
        ],
        existentes,
      ),
    ).toEqual(['src/domain/texto/marcado.ts', 'src/application/direcciones.ts']);
  });

  it('y los que vigilaba una prueba que ha cambiado, aunque la prueba ya no exista', () => {
    expect(archivosQueMutar(['src/domain/texto/marcado.propiedades.ts'], existentes)).toEqual([
      'src/domain/texto/marcado.ts',
    ]);
    expect(archivosQueMutar(['src/domain/curriculo/_pruebas/plan.ts'], existentes)).toEqual([
      'src/domain/curriculo/capitulo.ts',
      'src/domain/curriculo/lectura.ts',
    ]);
  });

  it('un módulo borrado no se puede mutar', () => {
    expect(archivosQueMutar(['src/domain/viejo/nada.ts'], existentes)).toEqual([]);
    expect(archivosQueMutar([], existentes)).toEqual([]);
  });
});
