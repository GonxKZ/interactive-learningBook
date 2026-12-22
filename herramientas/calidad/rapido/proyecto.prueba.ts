/**
 * Un proyecto pequeño en memoria. Cada caso cambia un archivo y mira qué comprobaciones hay que repetir:
 * las que podrían dar otro resultado, todas; las demás, ninguna.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { afterAll, describe, expect, it } from 'vitest';
import { leerArbol } from './arbol.ts';
import {
  claveDeAstro,
  claveDeConstruccion,
  claveDelSitio,
  claveDeTipos,
  clavesDeEstilo,
  clavesDeFormato,
  configuracionDeVitest,
  leerProyecto,
} from './proyecto.ts';
import type { Proyecto } from './proyecto.ts';

const ARCHIVOS: Readonly<Record<string, string>> = {
  'package.json': '{}',
  'pnpm-lock.yaml': '',
  'tsconfig.json': '{}',
  '.prettierrc.json': '{}',
  'eslint.config.js': '',
  'vitest.config.ts': '',
  'astro.config.ts': "import { formulas } from './integraciones/formulas.ts';",
  'integraciones/formulas.ts': "import { dibujar } from '#dominio/formula.ts';",
  'src/content.config.ts': '',
  'src/tipos.d.ts': "declare module '*.astro' {}",
  'src/domain/formula.ts': 'export const dibujar = 1;',
  'src/domain/suelto.ts': 'export const suelto = 1;',
  'src/domain/suelto.prueba.ts': "import { suelto } from './suelto.ts';",
  'src/domain/hondo.ts': "import { suelto } from './suelto.ts';",
  'src/ui/Nota.astro': "---\nimport { dibujar } from '#dominio/formula.ts';\n---",
  'src/ui/hoja.css': 'a {}',
  'src/ui/registro.ts': "import Nota from './Nota.astro';",
  'src/ui/mesas.ts': "export const mesas = import.meta.glob<Mesa>('/src/domain/mesas/*/mesa.ts');",
  'src/domain/mesas/una/mesa.ts': "import { motor } from './motor.ts';",
  'src/domain/mesas/una/motor.ts': 'export const motor = 1;',
  'src/pages/index.astro': "---\nimport Nota from '#ui/Nota.astro';\n---",
  'contenido/v1/uno.mdx': 'Uno.',
  'docs/adr/0001.md': 'Una decisión.',
  'docs/guias/componentes/README.md': '<Nota />',
  'pruebas/construccion/libro.prueba.ts': "import { x } from './ayuda.ts';",
  'pruebas/construccion/ayuda.ts': '',
};
const IMPORTS = { '#dominio/*': './src/domain/*', '#ui/*': './src/ui/*' };

const raiz = mkdtempSync(join(tmpdir(), 'proyecto-'));
afterAll(() => {
  rmSync(raiz, { recursive: true, force: true });
});
const escribir = (ruta: string, texto: string): void => {
  mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
  writeFileSync(join(raiz, ruta), texto);
};
execFileSync('git', ['init', '-q'], { cwd: raiz });
for (const [ruta, texto] of Object.entries(ARCHIVOS)) escribir(ruta, texto);
execFileSync('git', ['add', '-A'], { cwd: raiz });
execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', 'commit', '-qm', 'base'], { cwd: raiz });

const leer = (): Proyecto => leerProyecto(leerArbol(raiz), IMPORTS);

function claves(proyecto: Proyecto): ReadonlyMap<string, string> {
  return new Map([
    ['tipos', claveDeTipos(proyecto, () => true)],
    ['astro', claveDeAstro(proyecto)],
    ['sitio', claveDelSitio(proyecto)],
    ['construccion', claveDeConstruccion(proyecto)],
    ['vitest', configuracionDeVitest(proyecto)],
    ...[...clavesDeEstilo(proyecto)].map(([ruta, clave]): [string, string] => [`estilo ${ruta}`, clave]),
    ...[...clavesDeFormato(proyecto)].map(([ruta, clave]): [string, string] => [`formato ${ruta}`, clave]),
  ]);
}
const ANTES = claves(leer());

/** Lo que hay que repetir después de escribir (o borrar, con `null`) un archivo, que luego se deja como estaba. */
function alCambiar(ruta: string, texto: string | null): readonly string[] {
  if (texto === null) rmSync(join(raiz, ruta));
  else escribir(ruta, texto);
  const ahora = claves(leer());
  const original = ARCHIVOS[ruta];
  if (original === undefined) rmSync(join(raiz, ruta));
  else escribir(ruta, original);
  return [...ahora]
    .filter(([nombre, clave]) => ANTES.get(nombre) !== clave)
    .map(([nombre]) => nombre)
    .sort();
}

describe('qué hay que repetir', () => {
  it('sin cambios, nada', () => {
    expect(claves(leer())).toEqual(ANTES);
  });

  it('un módulo que no se dibuja: los tipos, y el estilo de quien lo usa aunque nadie lo haya tocado', () => {
    expect(alCambiar('src/domain/suelto.ts', 'export const suelto: unknown = 1;')).toEqual([
      'estilo src/domain/hondo.ts',
      'estilo src/domain/suelto.prueba.ts',
      'estilo src/domain/suelto.ts',
      'formato src/domain/suelto.ts',
      'tipos',
    ]);
  });

  it('un módulo que acaba en una página: también Astro, el libro y las pruebas de construcción', () => {
    expect(alCambiar('src/domain/formula.ts', 'export const dibujar = 2;')).toEqual(
      expect.arrayContaining(['astro', 'construccion', 'sitio', 'tipos', 'estilo integraciones/formulas.ts']),
    );
  });

  it('un módulo que nadie importa y que un componente encuentra por su carpeta', () => {
    const loDibujado = ['construccion', 'sitio'];
    expect(alCambiar('src/domain/mesas/una/motor.ts', 'export const motor = 2;')).toEqual(
      expect.arrayContaining(loDibujado),
    );
    expect(alCambiar('src/domain/mesas/otra/mesa.ts', 'export const nueva = 1;')).toEqual(
      expect.arrayContaining(loDibujado),
    );
    expect(alCambiar('src/domain/mesas/suelta.ts', 'export const suelta = 1;')).not.toContain('sitio');
  });

  it('un componente: `tsc` no ve sus propiedades, pero `astro check` sí las mira en quien lo usa', () => {
    const repetir = alCambiar('src/ui/Nota.astro', '<p>Otra cosa</p>');
    expect(repetir).toEqual(
      expect.arrayContaining(['astro', 'sitio', 'construccion', 'estilo src/ui/registro.ts']),
    );
  });

  it('una hoja de estilo: el libro y su construcción', () => {
    expect(alCambiar('src/ui/hoja.css', 'b {}')).toEqual([
      'construccion',
      'formato src/ui/hoja.css',
      'sitio',
    ]);
  });

  it('un capítulo: el libro. Las pruebas de construcción llevan los suyos', () => {
    expect(alCambiar('contenido/v1/uno.mdx', 'Otro.')).toEqual(['formato contenido/v1/uno.mdx', 'sitio']);
    expect(alCambiar('contenido/v1/dos.mdx', 'Dos.')).toEqual(['formato contenido/v1/dos.mdx', 'sitio']);
    expect(alCambiar('contenido/v1/uno.mdx', null)).toEqual(['sitio']);
  });

  it('un documento, solo su formato; la guía de componentes se construye', () => {
    expect(alCambiar('docs/adr/0001.md', 'Otra.')).toEqual(['formato docs/adr/0001.md']);
    expect(alCambiar('docs/guias/componentes/README.md', '<Otra />')).toEqual([
      'construccion',
      'formato docs/guias/componentes/README.md',
      'sitio',
    ]);
  });

  it('un archivo que declara tipos para todos: el estilo entero, aunque nadie lo importe', () => {
    const repetir = alCambiar('src/tipos.d.ts', "declare module '*.astro' { export const x: 1; }");
    expect(repetir).toEqual(expect.arrayContaining(['astro', 'tipos']));
    expect(repetir.filter((nombre) => nombre.startsWith('estilo'))).toHaveLength(
      [...ANTES.keys()].filter((nombre) => nombre.startsWith('estilo')).length,
    );
    expect(alCambiar('src/domain/nuevo.ts', 'declare global { interface Window { x: 1 } }')).toEqual(
      expect.arrayContaining(['estilo src/domain/hondo.ts', 'astro', 'tipos']),
    );
  });

  it.each(['package.json', 'pnpm-lock.yaml'])('%s: todo', (ruta) => {
    expect(alCambiar(ruta, '{"otro":1}')).toEqual([...ANTES.keys()].sort());
  });

  it('las opciones de cada herramienta: todo lo suyo', () => {
    const que = (ruta: string, empieza: string): number =>
      alCambiar(ruta, '{"otro":1}').filter((nombre) => nombre.startsWith(empieza)).length;
    const cuantas = (empieza: string): number =>
      [...ANTES.keys()].filter((nombre) => nombre.startsWith(empieza)).length;
    expect(que('.prettierrc.json', 'formato')).toBe(cuantas('formato'));
    expect(que('src/.prettierrc.yaml', 'formato')).toBe(cuantas('formato') + 1);
    expect(que('eslint.config.js', 'estilo')).toBe(cuantas('estilo'));
    expect(que('tsconfig.json', 'estilo')).toBe(cuantas('estilo'));
    expect(alCambiar('vitest.config.ts', '// otra')).toContain('vitest');
  });
});
