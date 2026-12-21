/**
 * Decide qué comprobaciones hacen falta para lo que ha cambiado en una rama.
 *
 * Es puro: recibe la lista de archivos modificados y borrados junto con el grafo de dependencias, y
 * devuelve el plan mínimo que cubre todo lo afectado sin repetir trabajo innecesario.
 */
import type { Estados } from './cambios.ts';
import { afectados } from './grafo.ts';
import type { Grafo } from './grafo.ts';

export type Alcance =
  { readonly todo: true } | { readonly todo: false; readonly archivos: readonly string[] };

export interface Plan {
  readonly guardia: readonly string[];
  readonly formato: Alcance;
  readonly tipos: boolean;
  readonly astro: Alcance;
  readonly lint: Alcance;
  readonly pruebas: Alcance;
  readonly construccion: Alcance;
  readonly capitulos: readonly string[];
  readonly muestra: boolean;
  readonly navegador: readonly string[];
}

const DEPENDENCIAS = new Set(['package.json', 'pnpm-lock.yaml']);
const CONFIG_FORMATO = new Set(['.prettierrc.json', '.prettierignore', '.editorconfig', ...DEPENDENCIAS]);
const CONFIG_TIPOS = new Set(['tsconfig.json', 'tsconfig.dominio.json', 'astro.config.ts', ...DEPENDENCIAS]);
const CONFIG_ASTRO = new Set(['tsconfig.json', 'astro.config.ts', 'src/content.config.ts', ...DEPENDENCIAS]);
const CONFIG_LINT = new Set(['eslint.config.js', 'tsconfig.json', 'tsconfig.dominio.json', ...DEPENDENCIAS]);
const CONFIG_PRUEBAS = new Set([
  'vitest.config.ts',
  'pruebas/configuracion/propiedades.ts',
  'tsconfig.json',
  ...DEPENDENCIAS,
]);
const CONFIG_NAVEGADOR = new Set(['playwright.config.ts', ...DEPENDENCIAS]);
const DISPARA_MUESTRA = new Set([
  'astro.config.ts',
  'src/content.config.ts',
  'docs/guias/componentes/README.md',
  ...DEPENDENCIAS,
]);
const PREFIJOS_MUESTRA = ['integraciones/', 'src/pages/', 'src/ui/', 'public/'];
const IGNORADOS_LINT = [
  'dist/',
  '.astro/',
  '.cache/',
  '.worktrees/',
  '.equipo/',
  '.stryker-tmp/',
  'coverage/',
  'reports/',
  'playwright-report/',
  'test-results/',
  'ejemplos/',
  'rayosx/',
  'datos/',
  'public/',
];

const CODIGO_JS_TS = /\.(?:ts|tsx|mts|cts|js|mjs|cjs|astro)$/u;
const CODIGO_TS = /\.(?:ts|tsx|mts|cts)$/u;
const CAPITULO = /^contenido\/(?:.+\/)?(?!_)[^/]+\.(?:mdx?|markdown)$/iu;
const PRUEBA_CONSTRUCCION = /^pruebas\/construccion\/.*\.(?:prueba|propiedades)\.ts$/u;
const PRUEBA_NAVEGADOR = /^pruebas\/navegador\/.*\.navegador\.ts$/u;
const ES_ARCHIVO_DE_PRUEBA = /\.(?:prueba|propiedades)\.tsx?$/u;
const REGLAS_ARQUITECTURA = 'pruebas/arquitectura/reglas.prueba.ts';
const PRUEBAS_DE_ORTOGRAFIA = [
  'herramientas/ortografia/datos.prueba.ts',
  'herramientas/ortografia/comprobar.prueba.ts',
] as const;
const PRUEBA_BIBLIOTECA_REAL = 'pruebas/biblioteca/real.prueba.ts';
const EXTENSIONES_HERMANAS = ['.prueba.ts', '.prueba.tsx', '.propiedades.ts', '.propiedades.tsx'] as const;

const ordenar = (rutas: Iterable<string>): readonly string[] => [...new Set(rutas)].sort();

const esRevisablePorLint = (ruta: string): boolean =>
  CODIGO_JS_TS.test(ruta) && !IGNORADOS_LINT.some((prefijo) => ruta.startsWith(prefijo));

const esCodigoDePruebas = (ruta: string): boolean =>
  CODIGO_JS_TS.test(ruta) && !ruta.startsWith('pruebas/construccion/') && !PRUEBA_NAVEGADOR.test(ruta);

const toca = (rutas: readonly string[], conjunto: ReadonlySet<string>): boolean =>
  rutas.some((ruta) => conjunto.has(ruta));

const tocaMuestra = (ruta: string): boolean =>
  DISPARA_MUESTRA.has(ruta) || PREFIJOS_MUESTRA.some((prefijo) => ruta.startsWith(prefijo));

const cambiaAyudanteDeConstruccion = (ruta: string): boolean =>
  ruta === 'vitest.construccion.config.ts' ||
  DEPENDENCIAS.has(ruta) ||
  (ruta.startsWith('pruebas/construccion/') && !PRUEBA_CONSTRUCCION.test(ruta));

function anadirSiExiste(
  entradas: Set<string>,
  prueba: string,
  grafo: Grafo,
  eliminados: ReadonlySet<string>,
): void {
  if (grafo.archivos.has(prueba) && !eliminados.has(prueba)) entradas.add(prueba);
}

function alcanceDePruebas(
  presentes: readonly string[],
  borrados: readonly string[],
  eliminados: ReadonlySet<string>,
  grafo: Grafo,
): Alcance {
  const todos = [...presentes, ...borrados];
  if (toca(todos, CONFIG_PRUEBAS)) return { todo: true };

  const entradas = new Set<string>();
  for (const ruta of presentes) {
    if (esCodigoDePruebas(ruta)) {
      entradas.add(ruta);
      if (/\.tsx?$/u.test(ruta) && !ES_ARCHIVO_DE_PRUEBA.test(ruta)) {
        const base = ruta.replace(/\.tsx?$/u, '');
        const alcanzados = afectados(grafo, [ruta]);
        for (const extension of EXTENSIONES_HERMANAS) {
          const hermana = `${base}${extension}`;
          if (!alcanzados.has(hermana)) anadirSiExiste(entradas, hermana, grafo, eliminados);
        }
      }
    } else if (grafo.dependientes.has(ruta)) {
      for (const dependiente of afectados(grafo, [ruta])) {
        if (!eliminados.has(dependiente) && esCodigoDePruebas(dependiente)) entradas.add(dependiente);
      }
    }
  }
  for (const dependiente of afectados(grafo, borrados)) {
    if (!eliminados.has(dependiente) && esCodigoDePruebas(dependiente)) entradas.add(dependiente);
  }
  if (todos.includes('eslint.config.js')) {
    anadirSiExiste(entradas, REGLAS_ARQUITECTURA, grafo, eliminados);
  }
  if (todos.some((ruta) => ruta.startsWith('datos/ortografia/'))) {
    for (const prueba of PRUEBAS_DE_ORTOGRAFIA) anadirSiExiste(entradas, prueba, grafo, eliminados);
  }
  if (todos.some((ruta) => ruta.startsWith('datos/'))) {
    anadirSiExiste(entradas, PRUEBA_BIBLIOTECA_REAL, grafo, eliminados);
  }
  return { todo: false, archivos: ordenar(entradas) };
}

export function planificar(cambios: Estados, grafo: Grafo): Plan {
  const presentes = ordenar(cambios.presentes);
  const borrados = ordenar(cambios.borrados);
  const todos = [...presentes, ...borrados];
  const eliminados = new Set(borrados);
  const alcanzados = [...afectados(grafo, todos)];
  const alcanzadosPresentes = alcanzados.filter((ruta) => !eliminados.has(ruta));

  const formato: Alcance = toca(todos, CONFIG_FORMATO)
    ? { todo: true }
    : { todo: false, archivos: presentes.filter((ruta) => !/^contenido\/.*\.mdx$/u.test(ruta)) };

  const tipos = toca(todos, CONFIG_TIPOS) || alcanzados.some((ruta) => CODIGO_TS.test(ruta));

  const astro: Alcance = toca(todos, CONFIG_ASTRO)
    ? { todo: true }
    : { todo: false, archivos: ordenar(alcanzadosPresentes.filter((ruta) => ruta.endsWith('.astro'))) };

  const lint: Alcance = toca(todos, CONFIG_LINT)
    ? { todo: true }
    : { todo: false, archivos: ordenar(alcanzadosPresentes.filter(esRevisablePorLint)) };

  const pruebas = alcanceDePruebas(presentes, borrados, eliminados, grafo);

  const construccion: Alcance = todos.some(cambiaAyudanteDeConstruccion)
    ? { todo: true }
    : {
        todo: false,
        archivos: ordenar(alcanzadosPresentes.filter((ruta) => PRUEBA_CONSTRUCCION.test(ruta))),
      };

  const capitulos = presentes.filter((ruta) => CAPITULO.test(ruta));
  const muestra = alcanzados.some(tocaMuestra);

  const navegador = toca(todos, CONFIG_NAVEGADOR)
    ? ordenar(
        [...grafo.archivos, ...presentes].filter(
          (ruta) => !eliminados.has(ruta) && PRUEBA_NAVEGADOR.test(ruta),
        ),
      )
    : ordenar(alcanzadosPresentes.filter((ruta) => PRUEBA_NAVEGADOR.test(ruta)));

  return {
    guardia: presentes,
    formato,
    tipos,
    astro,
    lint,
    pruebas,
    construccion,
    capitulos,
    muestra,
    navegador,
  };
}
