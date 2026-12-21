import { describe, expect, it } from 'vitest';
import { crearGrafo, leerAlias } from './grafo.ts';
import { planificar } from './plan.ts';

const alias = leerAlias({ '#dominio/*': './src/domain/*', '#ui/*': './src/ui/*' });
const grafo = crearGrafo(
  new Map([
    ['src/domain/texto/marcado.ts', ''],
    ['src/domain/texto/marcado.prueba.ts', "import { x } from './marcado.ts';"],
    ['src/ui/texto/Marcado.tsx', "import { x } from '#dominio/texto/marcado.ts';"],
    ['src/ui/editorial/Nota.astro', "---\nimport { x } from '#dominio/texto/marcado.ts';\n---"],
    ['src/ui/composicion/componentes.ts', "import Nota from '#ui/editorial/Nota.astro';"],
    [
      'src/pages/libro/[capitulo].astro',
      "---\nimport { componentes } from '#ui/composicion/componentes.ts';\n---",
    ],
    ['pruebas/navegador/movil.navegador.ts', "await import('#ui/movimiento/movil.ts');"],
    ['src/ui/movimiento/movil.ts', ''],
    ['herramientas/ortografia/comprobar.ts', ''],
    [
      'herramientas/ortografia/comprobar.prueba.ts',
      "spawnSync(process.execPath, ['herramientas/ortografia/comprobar.ts']);",
    ],
    ['herramientas/ortografia/datos.prueba.ts', ''],
    ['pruebas/biblioteca/real.prueba.ts', ''],
  ]),
  alias,
);
const plan = (presentes: readonly string[], borrados: readonly string[] = []) =>
  planificar({ presentes, borrados }, grafo);

describe('qué se comprueba según lo que cambia', () => {
  it('sin cambios no se comprueba nada', () => {
    expect(plan([])).toEqual({
      guardia: [],
      formato: { todo: false, archivos: [] },
      tipos: false,
      astro: { todo: false, archivos: [] },
      lint: { todo: false, archivos: [] },
      pruebas: { todo: false, archivos: [] },
      construccion: { todo: false, archivos: [] },
      capitulos: [],
      muestra: false,
      navegador: [],
    });
  });

  it('un módulo del dominio: sus tipos, quien lo usa y sus pruebas', () => {
    const resultado = plan(['src/domain/texto/marcado.ts']);
    expect(resultado.guardia).toEqual(['src/domain/texto/marcado.ts']);
    expect(resultado.formato).toEqual({ todo: false, archivos: ['src/domain/texto/marcado.ts'] });
    expect(resultado.tipos).toBe(true);
    expect(resultado.lint).toEqual({
      todo: false,
      archivos: [
        'src/domain/texto/marcado.prueba.ts',
        'src/domain/texto/marcado.ts',
        'src/pages/libro/[capitulo].astro',
        'src/ui/composicion/componentes.ts',
        'src/ui/editorial/Nota.astro',
        'src/ui/texto/Marcado.tsx',
      ],
    });
    expect(resultado.astro).toEqual({
      todo: false,
      archivos: ['src/pages/libro/[capitulo].astro', 'src/ui/editorial/Nota.astro'],
    });
    expect(resultado.pruebas).toEqual({ todo: false, archivos: ['src/domain/texto/marcado.ts'] });
    expect(resultado.muestra).toBe(true);
    expect(resultado.capitulos).toEqual([]);
  });

  it('un capítulo: su formato no, pero que se construya', () => {
    const resultado = plan(['contenido/v2/ambito-y-vida.mdx']);
    expect(resultado.capitulos).toEqual(['contenido/v2/ambito-y-vida.mdx']);
    expect(resultado.tipos).toBe(false);
    expect(resultado.lint).toEqual({ todo: false, archivos: [] });
    expect(resultado.pruebas).toEqual({ todo: false, archivos: [] });
    expect(resultado.muestra).toBe(false);
  });

  it('una nota de quien escribe no es un capítulo', () => {
    expect(plan(['contenido/v2/_notas.mdx']).capitulos).toEqual([]);
  });

  it('un archivo borrado: los tipos y quien lo importaba', () => {
    const resultado = plan([], ['src/domain/texto/marcado.ts']);
    expect(resultado.tipos).toBe(true);
    expect(resultado.guardia).toEqual([]);
    expect(resultado.formato).toEqual({ todo: false, archivos: [] });
    expect(resultado.lint).toEqual({
      todo: false,
      archivos: [
        'src/domain/texto/marcado.prueba.ts',
        'src/pages/libro/[capitulo].astro',
        'src/ui/composicion/componentes.ts',
        'src/ui/editorial/Nota.astro',
        'src/ui/texto/Marcado.tsx',
      ],
    });
    expect(resultado.pruebas).toEqual({
      todo: false,
      archivos: [
        'src/domain/texto/marcado.prueba.ts',
        'src/pages/libro/[capitulo].astro',
        'src/ui/composicion/componentes.ts',
        'src/ui/editorial/Nota.astro',
        'src/ui/texto/Marcado.tsx',
      ],
    });
  });

  it('la configuración de una herramienta la pasa entera', () => {
    expect(plan(['eslint.config.js']).lint).toEqual({ todo: true });
    expect(plan(['.prettierrc.json']).formato).toEqual({ todo: true });
    expect(plan(['.prettierignore']).formato).toEqual({ todo: true });
    expect(plan(['vitest.config.ts']).pruebas).toEqual({ todo: true });
    expect(plan(['pruebas/configuracion/propiedades.ts']).pruebas).toEqual({ todo: true });
    const tsconfig = plan(['tsconfig.json']);
    expect([tsconfig.tipos, tsconfig.astro, tsconfig.lint, tsconfig.pruebas]).toEqual([
      true,
      { todo: true },
      { todo: true },
      { todo: true },
    ]);
  });

  it('las dependencias lo pasan todo', () => {
    for (const archivo of ['package.json', 'pnpm-lock.yaml']) {
      const resultado = plan([archivo]);
      expect(resultado.tipos).toBe(true);
      expect(resultado.muestra).toBe(true);
      for (const paso of [resultado.formato, resultado.astro, resultado.lint, resultado.pruebas]) {
        expect(paso).toEqual({ todo: true });
      }
    }
  });

  it('las pruebas de construcción que cambian, y todas si cambia su configuración o su ayudante', () => {
    expect(plan(['pruebas/construccion/construccion.prueba.ts']).construccion).toEqual({
      todo: false,
      archivos: ['pruebas/construccion/construccion.prueba.ts'],
    });
    expect(plan(['pruebas/construccion/construir.ts']).construccion).toEqual({ todo: true });
    expect(plan(['vitest.construccion.config.ts']).construccion).toEqual({ todo: true });
  });

  it('lo que cambia la construcción del sitio construye la guía de componentes', () => {
    for (const archivo of [
      'astro.config.ts',
      'src/content.config.ts',
      'integraciones/formulas.ts',
      'src/pages/index.astro',
      'docs/guias/componentes/README.md',
      'src/ui/estilo/tokens.css',
    ]) {
      expect(plan([archivo]).muestra, archivo).toBe(true);
    }
    expect(plan(['docs/adr/0010-estrategia-de-pruebas.md']).muestra).toBe(false);
  });

  it('las pruebas de navegador que usan lo cambiado, aunque lo importen dentro de la página', () => {
    expect(plan(['src/ui/movimiento/movil.ts']).navegador).toEqual(['pruebas/navegador/movil.navegador.ts']);
    expect(plan(['playwright.config.ts']).navegador).toEqual(['pruebas/navegador/movil.navegador.ts']);
    expect(plan(['src/domain/texto/marcado.ts']).navegador).toEqual([]);
  });

  it('las tablas de datos y las órdenes probadas por proceso disparan sus pruebas aunque no las importen', () => {
    expect(plan(['datos/ortografia/sello.json']).pruebas).toEqual({
      todo: false,
      archivos: [
        'herramientas/ortografia/comprobar.prueba.ts',
        'herramientas/ortografia/datos.prueba.ts',
        'pruebas/biblioteca/real.prueba.ts',
      ],
    });
    expect(plan(['datos/ortografia/grafo.es.json']).pruebas).toEqual({
      todo: false,
      archivos: [
        'herramientas/ortografia/comprobar.prueba.ts',
        'herramientas/ortografia/datos.prueba.ts',
        'pruebas/biblioteca/real.prueba.ts',
      ],
    });
    expect(plan(['datos/instantanea/obras.jsonl']).pruebas).toEqual({
      todo: false,
      archivos: ['pruebas/biblioteca/real.prueba.ts'],
    });
    expect(plan(['datos/correcciones/catalogo.json']).pruebas).toEqual({
      todo: false,
      archivos: ['pruebas/biblioteca/real.prueba.ts'],
    });
    expect(plan(['datos/textos/obras/01.jsonl']).pruebas).toEqual({
      todo: false,
      archivos: ['pruebas/biblioteca/real.prueba.ts'],
    });
    expect(plan(['herramientas/ortografia/comprobar.ts']).pruebas).toEqual({
      todo: false,
      archivos: ['herramientas/ortografia/comprobar.prueba.ts', 'herramientas/ortografia/comprobar.ts'],
    });
  });

  it('un documento solo pasa la guardia y el formato', () => {
    const resultado = plan(['docs/adr/0010-estrategia-de-pruebas.md']);
    expect(resultado).toEqual({
      guardia: ['docs/adr/0010-estrategia-de-pruebas.md'],
      formato: { todo: false, archivos: ['docs/adr/0010-estrategia-de-pruebas.md'] },
      tipos: false,
      astro: { todo: false, archivos: [] },
      lint: { todo: false, archivos: [] },
      pruebas: { todo: false, archivos: [] },
      construccion: { todo: false, archivos: [] },
      capitulos: [],
      muestra: false,
      navegador: [],
    });
  });
});
