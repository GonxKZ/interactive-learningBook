import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { crearGrafo, leerAlias } from './grafo.ts';
import { planificar } from './plan.ts';
import { formatearDuracion, ordenesDelPlan, revisarGuardia } from './rapido.ts';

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

  it('para un módulo del dominio lanza guardia, formato, tipos incrementales, lint con caché y vitest related', () => {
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

  it('al cambiar eslint.config.js marca limpiar la caché de ESLint', () => {
    const plan = planificar({ presentes: ['eslint.config.js'], borrados: [] }, grafo);
    const lint = ordenesDelPlan(plan, { arreglar: false }).find((paso) => paso.nombre === 'lint');
    expect(lint).toMatchObject({
      clase: 'orden',
      limpiarCache: '.cache/eslint',
      argumentos: [
        'exec',
        'eslint',
        '.',
        '--max-warnings',
        '0',
        '--cache',
        '--cache-location',
        '.cache/eslint',
      ],
    });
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
