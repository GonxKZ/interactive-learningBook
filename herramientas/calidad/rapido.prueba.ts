import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { crearGrafo, leerAlias } from './grafo.ts';
import { planificar } from './plan.ts';
import { formatearDuracion, necesitaAstroSync, ordenesDelPlan, revisarGuardia } from './rapido.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

const alias = leerAlias({ '#dominio/*': './src/domain/*', '#ui/*': './src/ui/*' });
const grafo = crearGrafo(
  new Map([
    ['src/domain/azar/azar.ts', ''],
    ['src/domain/azar/azar.prueba.ts', "import { x } from './azar.ts';"],
    ['src/ui/movimiento/movil.ts', ''],
    ['pruebas/navegador/movil.navegador.ts', "await import('#ui/movimiento/movil.ts');"],
    ['pruebas/construccion/construccion.prueba.ts', "import { construir } from './construir.ts';"],
    ['pruebas/construccion/construir.ts', ''],
  ]),
  alias,
);

describe('órdenes que genera un plan', () => {
  it('sin cambios no genera ninguna orden', () => {
    const plan = planificar({ presentes: [], borrados: [] }, grafo);
    expect(ordenesDelPlan(plan, { arreglar: false })).toEqual([]);
  });

  it('para un módulo del dominio lanza guardia, formato, tipos incrementales, lint dirigido y vitest related', () => {
    const plan = planificar({ presentes: ['src/domain/azar/azar.ts'], borrados: [] }, grafo);
    const ordenes = ordenesDelPlan(plan, { arreglar: false });
    expect(ordenes.map((paso) => paso.nombre)).toEqual([
      'guardia',
      'formato',
      'tipos:dominio',
      'tipos:app',
      'lint',
      'pruebas',
    ]);
    const formato = ordenes.find((paso) => paso.nombre === 'formato');
    expect(formato).toMatchObject({
      clase: 'orden',
      argumentos: ['exec', 'prettier', '--check', '--ignore-unknown', 'src/domain/azar/azar.ts'],
    });
    const pruebas = ordenes.find((paso) => paso.nombre === 'pruebas');
    expect(pruebas).toMatchObject({
      clase: 'orden',
      argumentos: [
        'exec',
        'vitest',
        'related',
        '--run',
        '--maxWorkers=3',
        '--passWithNoTests',
        'src/domain/azar/azar.ts',
      ],
    });
  });

  it('con --arreglar escribe el formato en lugar de comprobarlo', () => {
    const plan = planificar({ presentes: ['src/domain/azar/azar.ts'], borrados: [] }, grafo);
    const formato = ordenesDelPlan(plan, { arreglar: true }).find((paso) => paso.nombre === 'formato');
    expect(formato).toMatchObject({
      clase: 'orden',
      argumentos: ['exec', 'prettier', '--write', '--ignore-unknown', 'src/domain/azar/azar.ts'],
    });
  });

  it('cuando ya corre construccion.prueba.ts no repite la muestra de la guía', () => {
    const plan = planificar(
      {
        presentes: ['integraciones/formulas.ts', 'pruebas/construccion/construccion.prueba.ts'],
        borrados: [],
      },
      grafo,
    );
    expect(plan.muestra).toBe(true);
    const nombres = ordenesDelPlan(plan, { arreglar: false }).map((paso) => paso.nombre);
    expect(nombres).toContain('construccion');
    expect(nombres).not.toContain('muestra');
  });

  it('si cambia algo de la interfaz sin tocar construccion.prueba.ts, construye la muestra y pasa las pruebas de navegador afectadas', () => {
    const plan = planificar({ presentes: ['src/ui/movimiento/movil.ts'], borrados: [] }, grafo);
    const ordenes = ordenesDelPlan(plan, { arreglar: false });
    expect(ordenes.map((paso) => paso.nombre)).toContain('muestra');
    expect(ordenes.find((paso) => paso.nombre === 'navegador')).toMatchObject({
      clase: 'orden',
      argumentos: ['exec', 'playwright', 'test', '--workers=1', 'pruebas/navegador/movil.navegador.ts'],
    });
  });

  it('un capítulo solo pasa la guardia y su propia construcción', () => {
    const plan = planificar({ presentes: ['contenido/v2/ambito-y-vida.mdx'], borrados: [] }, grafo);
    expect(ordenesDelPlan(plan, { arreglar: false }).map((paso) => paso.nombre)).toEqual([
      'guardia',
      'capitulos',
    ]);
  });

  it('el lint dirigido y el completo corren sin --cache para no ocultar errores con tipos en dependientes', () => {
    const dirigido = planificar({ presentes: ['src/domain/azar/azar.ts'], borrados: [] }, grafo);
    const lintDirigido = ordenesDelPlan(dirigido, { arreglar: false }).find((paso) => paso.nombre === 'lint');
    expect(lintDirigido).toMatchObject({
      clase: 'orden',
      argumentos: [
        'exec',
        'eslint',
        '--max-warnings',
        '0',
        '--no-warn-ignored',
        'src/domain/azar/azar.prueba.ts',
        'src/domain/azar/azar.ts',
      ],
    });

    const completo = planificar({ presentes: ['eslint.config.js'], borrados: [] }, grafo);
    const lintCompleto = ordenesDelPlan(completo, { arreglar: false }).find((paso) => paso.nombre === 'lint');
    expect(lintCompleto).toMatchObject({
      clase: 'orden',
      argumentos: ['exec', 'eslint', '.', '--max-warnings', '0'],
    });
  });

  it('pide astro sync si faltan los tipos generados o si cambia content.config.ts o astro.config.ts', () => {
    const planModulo = planificar({ presentes: ['src/domain/azar/azar.ts'], borrados: [] }, grafo);
    expect(
      necesitaAstroSync({ presentes: ['src/domain/azar/azar.ts'], borrados: [] }, planModulo, false),
    ).toBe(true);
    expect(
      necesitaAstroSync({ presentes: ['src/domain/azar/azar.ts'], borrados: [] }, planModulo, true),
    ).toBe(false);

    const planContenido = planificar({ presentes: ['src/content.config.ts'], borrados: [] }, grafo);
    expect(
      necesitaAstroSync({ presentes: ['src/content.config.ts'], borrados: [] }, planContenido, true),
    ).toBe(true);

    const planAstro = planificar({ presentes: ['astro.config.ts'], borrados: [] }, grafo);
    expect(necesitaAstroSync({ presentes: ['astro.config.ts'], borrados: [] }, planAstro, true)).toBe(true);
  });
});

describe('lint dirigido frente a cambios de tipos en dependencias', () => {
  const carpetas: string[] = [];
  afterAll(() => {
    for (const carpeta of carpetas) rmSync(carpeta, { recursive: true, force: true });
  });

  it('detecta un error de regla con tipos en un dependiente sin editar, incluso tras una pasada previa', () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'rapido-eslint-'));
    carpetas.push(carpeta);
    symlinkSync(join(RAIZ, 'node_modules'), join(carpeta, 'node_modules'));
    writeFileSync(
      join(carpeta, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: 'ES2024',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          allowImportingTsExtensions: true,
          noEmit: true,
        },
      }),
    );
    writeFileSync(
      join(carpeta, 'eslint.config.mjs'),
      [
        "import tseslint from 'typescript-eslint';",
        'export default tseslint.config({',
        "  files: ['**/*.ts'],",
        '  extends: [...tseslint.configs.strictTypeChecked],',
        '  languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },',
        '});',
      ].join('\n'),
    );
    writeFileSync(join(carpeta, 'base.ts'), 'export const leer = (): string | null => null;\n');
    writeFileSync(
      join(carpeta, 'uso.ts'),
      "import { leer } from './base.ts';\nexport const x = leer() ?? '';\n",
    );

    const planLint = planificar(
      { presentes: ['base.ts'], borrados: [] },
      crearGrafo(
        new Map([
          ['base.ts', ''],
          ['uso.ts', "import { leer } from './base.ts';"],
        ]),
        [],
      ),
    );
    const paso = ordenesDelPlan(planLint, { arreglar: false }).find((p) => p.nombre === 'lint');
    expect(paso?.clase).toBe('orden');
    if (paso?.clase !== 'orden') return;

    const primera = spawnSync(paso.programa, paso.argumentos, { cwd: carpeta, encoding: 'utf8' });
    expect(primera.status).toBe(0);

    // Solo cambia el tipo de retorno de base.ts; uso.ts no se toca.
    writeFileSync(join(carpeta, 'base.ts'), "export const leer = (): string => '';\n");
    const segunda = spawnSync(paso.programa, paso.argumentos, { cwd: carpeta, encoding: 'utf8' });
    expect(segunda.status).toBe(1);
    expect(segunda.stdout + segunda.stderr).toContain('no-unnecessary-condition');
  });

  it('ejecutar rapido.ts desde una subcarpeta usa la raíz del proyecto para git y el grafo', () => {
    const desdeRaiz = spawnSync(
      process.execPath,
      ['herramientas/calidad/rapido.ts', '--desde', 'HEAD', '--plan'],
      { cwd: RAIZ, encoding: 'utf8' },
    );
    const desdeSub = spawnSync(
      process.execPath,
      ['../herramientas/calidad/rapido.ts', '--desde', 'HEAD', '--plan'],
      { cwd: join(RAIZ, 'src'), encoding: 'utf8' },
    );
    expect(desdeRaiz.status).toBe(0);
    expect(desdeSub.status).toBe(0);
    expect(desdeSub.stdout).toBe(desdeRaiz.stdout);

    const desdeSubGrafo = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        "import { gitEn } from '../herramientas/calidad/cambios.ts'; console.log(gitEn('..')(['ls-files', 'herramientas/calidad/rapido.ts'])?.trim());",
      ],
      { cwd: join(RAIZ, 'src'), encoding: 'utf8' },
    );
    expect(desdeSubGrafo.status).toBe(0);
    expect(desdeSubGrafo.stdout.trim()).toBe('herramientas/calidad/rapido.ts');
  });
});

describe('guardia en proceso', () => {
  const carpetas: string[] = [];
  afterAll(() => {
    for (const carpeta of carpetas) rmSync(carpeta, { recursive: true, force: true });
  });

  it('detecta un defecto de publicación solo en los archivos pedidos', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'rapido-guardia-'));
    carpetas.push(raiz);
    const limpio = join(raiz, 'src/bien.ts');
    const malo = join(raiz, 'src/mal.ts');
    const pdf = join(raiz, 'docs/manual.pdf');
    mkdirSync(dirname(limpio), { recursive: true });
    mkdirSync(dirname(pdf), { recursive: true });
    writeFileSync(limpio, 'export const ok = 1;\n');
    writeFileSync(malo, `const correo = '${['persona', 'empresa.invalid'].join('@')}';\n`);
    writeFileSync(pdf, '%PDF-1.4\n');

    expect(revisarGuardia(raiz, ['src/bien.ts'])).toEqual([]);
    expect(revisarGuardia(raiz, ['src/bien.ts', 'src/mal.ts', 'docs/manual.pdf'])).toEqual([
      'src/mal.ts: contiene 1 correo(s) electrónico(s)',
      'docs/manual.pdf: formato propio de la biblioteca primaria, que no se redistribuye',
    ]);
  });
});

describe('formato de duraciones', () => {
  it('muestra milisegundos por debajo de un segundo y segundos con coma a partir de ahí', () => {
    expect(formatearDuracion(42)).toBe('42 ms');
    expect(formatearDuracion(999.6)).toBe('1,0 s');
    expect(formatearDuracion(1450)).toBe('1,5 s');
  });
});
