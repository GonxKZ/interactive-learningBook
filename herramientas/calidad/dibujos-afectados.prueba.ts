import { globSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dibujosAfectados, dibujosAfectadosPor, relacionesDelLibro } from './dibujos-afectados.ts';
import type { Encargo } from './dibujos-afectados.ts';
import { idDe } from './mesas-afectadas.ts';

const SON_LOS_SUYOS = 'son los que usan algo de lo que cambia';

const LLEGAN: Readonly<Record<string, readonly string[]>> = {
  'src/domain/instrumentos/ins-uno/motor.ts': ['ins-uno'],
  'src/domain/texto/numeros.ts': ['ins-uno', 'lab02/cache'],
  'src/ui/laboratorios/lab02/cache/Vista.tsx': ['lab02/cache', 'ins-simulador'],
};
const afectados = (...cambiados: readonly string[]): Encargo =>
  dibujosAfectados(cambiados, {
    loUsaLaPrueba: (ruta) =>
      ruta === 'src/ui/laboratorio/banco.css' || ruta === 'pruebas/laboratorio/hojas.ts',
    llegan: (ruta) => LLEGAN[ruta] ?? [],
  });

describe('qué dibujos se miran cuando cambian unos archivos', () => {
  it('los que llegan a ellos, sin repetir', () => {
    expect(afectados('src/domain/texto/numeros.ts', 'src/domain/instrumentos/ins-uno/motor.ts')).toEqual({
      cuales: ['ins-uno', 'lab02/cache'],
      porque: SON_LOS_SUYOS,
    });
  });

  it('el de la carpeta y los que toman algo de ella', () => {
    expect(afectados('src/ui/instrumentos/ins-dos/vista.css')).toEqual({
      cuales: ['ins-dos'],
      porque: SON_LOS_SUYOS,
    });
    expect(afectados('src/ui/laboratorios/lab02/cache/Vista.tsx').cuales).toEqual([
      'ins-simulador',
      'lab02/cache',
    ]);
  });

  it('todos, si uno solo de los archivos lo usa la prueba', () => {
    expect(afectados('src/domain/instrumentos/ins-uno/motor.ts', 'src/ui/laboratorio/banco.css')).toEqual({
      cuales: 'todos',
      porque: 'cambia src/ui/laboratorio/banco.css, que se usa para mirarlos todos',
    });
    expect(afectados('pruebas/laboratorio/hojas.ts').cuales).toBe('todos');
  });

  it.each([
    'package.json',
    'pnpm-lock.yaml',
    'astro.config.ts',
    '.github/workflows/ci.yml',
    'public/fuentes/serif.woff2',
    'src/ui/libro/papel/Rueda.tsx',
    'src/domain/laboratorios/lab02/cache/tabla.json',
  ])('todos, si no se sabe a quién afecta: %s', (ruta) => {
    expect(afectados('src/domain/instrumentos/ins-uno/motor.ts', ruta)).toEqual({
      cuales: 'todos',
      porque: `cambia ${ruta}, y no se sabe a cuáles afecta`,
    });
  });

  it('ninguno, si solo cambian textos, otras pruebas o código que no usa ningún dibujo', () => {
    expect(
      afectados(
        'contenido/v1/cache.mdx',
        'docs/adr/0010-estrategia-de-pruebas.md',
        'ejemplos/cache/vecinos.c',
        'pruebas/navegador/letra.navegador.ts',
        'src/ui/instrumentos/ins-uno/geometria.prueba.ts',
        'src/ui/instrumentos/ins-uno/DIBUJO.md',
        'src/domain/curriculo/plan.ts',
        'src/ui/evidencia/ejecucion/escena.ts',
      ),
    ).toEqual({ cuales: [], porque: 'nada de lo que cambia llega a un dibujo' });
  });
});

describe('con los archivos del libro', () => {
  const dibujados = globSync('src/ui/{instrumentos/*,laboratorios/*/*}/Vista.tsx');
  const relaciones = relacionesDelLibro();

  it.each([
    'src/ui/laboratorio/Banco.tsx',
    'src/ui/laboratorio/banco.css',
    'src/ui/laboratorio/revision/hoja.tsx',
    'src/ui/estilo/tokens.css',
    'src/ui/armazon/Libro.astro',
    'src/application/laboratorio/pista.ts',
    'src/domain/laboratorios/nucleo/motor.ts',
    'herramientas/auditoria/nucleo/analisis/blancos.ts',
    'pruebas/laboratorio/medidas-de-hoja.ts',
    'pruebas/navegador/vistas.navegador.ts',
    'pruebas/navegador/sitio-de-tu-historia.navegador.ts',
  ])('%s obliga a mirarlos todos', (comun) => {
    expect(dibujosAfectadosPor([comun], relaciones)).toEqual({
      cuales: 'todos',
      porque: `cambia ${comun}, que se usa para mirarlos todos`,
    });
  });

  it('cambiar una vista obliga a mirar la suya y no todas', () => {
    for (const vista of dibujados.slice(0, 3)) {
      const { cuales } = dibujosAfectadosPor([vista], relaciones);
      expect(cuales).toContain(idDe(vista));
      expect(cuales).not.toBe('todos');
    }
  });

  it('si una mesa no tiene dibujo, no hay nada que mirar', () => {
    const sinDibujo = globSync('src/domain/instrumentos/*/instrumento.ts').find(
      (motor) => !dibujados.some((vista) => idDe(vista) === idDe(motor)),
    );
    if (sinDibujo === undefined) return;
    expect(dibujosAfectadosPor([sinDibujo], relaciones)).toEqual({
      cuales: [],
      porque: 'todavía no hay dibujo de lo que cambia',
    });
  });
});
