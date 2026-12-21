/**
 * Comprobaciones incrementales sobre lo que ha cambiado en la rama actual.
 *
 *   pnpm rapido                     comprueba solo lo afectado desde la base de la rama
 *   pnpm rapido --desde origin/main usa otra base
 *   pnpm rapido --plan              muestra qué comprobaría sin ejecutar nada
 *   pnpm rapido --arreglar          aplica el formato con Prettier antes del resto
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import paquete from '../../package.json' with { type: 'json' };
import { construir } from '../../pruebas/construccion/construir.ts';
import { defectosDePublicacion } from '../repo/reglas-publicacion.ts';
import { buscarBase, gitEn, leerCambios } from './cambios.ts';
import type { Estados, Git } from './cambios.ts';
import { crearGrafo, leerAlias } from './grafo.ts';
import type { Grafo } from './grafo.ts';
import { planificar } from './plan.ts';
import type { Plan } from './plan.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const BYTES_DE_SONDEO = 8000;
const CODIGO_GRAFO = /\.(?:ts|tsx|mts|cts|js|mjs|cjs|astro|mdx)$/u;
const IGNORADOS_GRAFO = [
  'dist/',
  '.astro/',
  '.cache/',
  '.worktrees/',
  '.equipo/',
  'ejemplos/',
  'rayosx/',
  'datos/',
  'public/',
];
const PRUEBA_CONSTRUCCION_PRINCIPAL = 'pruebas/construccion/construccion.prueba.ts';

export interface OpcionesDeOrden {
  readonly arreglar: boolean;
}

export type Paso =
  | {
      readonly clase: 'guardia';
      readonly nombre: 'guardia';
      readonly detalle: string;
      readonly archivos: readonly string[];
    }
  | {
      readonly clase: 'capitulos';
      readonly nombre: 'capitulos';
      readonly detalle: string;
      readonly archivos: readonly string[];
    }
  | {
      readonly clase: 'muestra';
      readonly nombre: 'muestra';
      readonly detalle: string;
    }
  | {
      readonly clase: 'orden';
      readonly nombre: string;
      readonly detalle: string;
      readonly programa: string;
      readonly argumentos: readonly string[];
      readonly entorno?: Readonly<Record<string, string>>;
    };

const cuenta = (n: number, singular: string, plural: string): string => `${n} ${n === 1 ? singular : plural}`;

export function ordenesDelPlan(plan: Plan, { arreglar }: OpcionesDeOrden): readonly Paso[] {
  const pasos: Paso[] = [];

  if (plan.guardia.length > 0) {
    pasos.push({
      clase: 'guardia',
      nombre: 'guardia',
      detalle: cuenta(plan.guardia.length, 'archivo', 'archivos'),
      archivos: plan.guardia,
    });
  }

  if (plan.formato.todo || plan.formato.archivos.length > 0) {
    const modo = arreglar ? '--write' : '--check';
    const argumentos = plan.formato.todo
      ? ['exec', 'prettier', modo, '.']
      : ['exec', 'prettier', modo, '--ignore-unknown', ...plan.formato.archivos];
    pasos.push({
      clase: 'orden',
      nombre: 'formato',
      detalle: plan.formato.todo
        ? 'todo el proyecto'
        : cuenta(plan.formato.archivos.length, 'archivo', 'archivos'),
      programa: 'pnpm',
      argumentos,
    });
  }

  if (plan.tipos) {
    pasos.push({
      clase: 'orden',
      nombre: 'tipos:dominio',
      detalle: 'tsconfig.dominio.json',
      programa: 'pnpm',
      argumentos: [
        'exec',
        'tsc',
        '--noEmit',
        '-p',
        'tsconfig.dominio.json',
        '--incremental',
        '--tsBuildInfoFile',
        '.cache/tipos-dominio.tsbuildinfo',
      ],
    });
    pasos.push({
      clase: 'orden',
      nombre: 'tipos:app',
      detalle: 'tsconfig.json',
      programa: 'pnpm',
      argumentos: [
        'exec',
        'tsc',
        '--noEmit',
        '-p',
        'tsconfig.json',
        '--incremental',
        '--tsBuildInfoFile',
        '.cache/tipos-app.tsbuildinfo',
      ],
    });
  }

  if (plan.astro.todo || plan.astro.archivos.length > 0) {
    pasos.push({
      clase: 'orden',
      nombre: 'tipos:astro',
      detalle: plan.astro.todo
        ? 'todo el proyecto'
        : cuenta(plan.astro.archivos.length, 'archivo .astro', 'archivos .astro'),
      programa: 'pnpm',
      argumentos: ['exec', 'astro', 'check', '--minimumFailingSeverity', 'warning'],
    });
  }

  if (plan.lint.todo || plan.lint.archivos.length > 0) {
    // Sin `--cache`: las reglas con tipos dependen de módulos importados y la caché por archivo oculta fallos.
    const argumentos = plan.lint.todo
      ? ['exec', 'eslint', '.', '--max-warnings', '0']
      : ['exec', 'eslint', '--max-warnings', '0', '--no-warn-ignored', ...plan.lint.archivos];
    pasos.push({
      clase: 'orden',
      nombre: 'lint',
      detalle: plan.lint.todo ? 'todo el proyecto' : cuenta(plan.lint.archivos.length, 'archivo', 'archivos'),
      programa: 'pnpm',
      argumentos,
    });
  }

  if (plan.pruebas.todo || plan.pruebas.archivos.length > 0) {
    const argumentos = plan.pruebas.todo
      ? ['exec', 'vitest', 'run', '--maxWorkers=3']
      : [
          'exec',
          'vitest',
          'related',
          '--run',
          '--maxWorkers=3',
          '--passWithNoTests',
          ...plan.pruebas.archivos,
        ];
    pasos.push({
      clase: 'orden',
      nombre: 'pruebas',
      detalle: plan.pruebas.todo ? 'todas' : cuenta(plan.pruebas.archivos.length, 'entrada', 'entradas'),
      programa: 'pnpm',
      argumentos,
    });
  }

  if (plan.construccion.todo || plan.construccion.archivos.length > 0) {
    const argumentos = plan.construccion.todo
      ? ['exec', 'vitest', 'run', '--config', 'vitest.construccion.config.ts']
      : ['exec', 'vitest', 'run', '--config', 'vitest.construccion.config.ts', ...plan.construccion.archivos];
    pasos.push({
      clase: 'orden',
      nombre: 'construccion',
      detalle: plan.construccion.todo
        ? 'todas'
        : cuenta(plan.construccion.archivos.length, 'archivo', 'archivos'),
      programa: 'pnpm',
      argumentos,
    });
  }

  if (plan.capitulos.length > 0) {
    pasos.push({
      clase: 'capitulos',
      nombre: 'capitulos',
      detalle: cuenta(plan.capitulos.length, 'capítulo', 'capítulos'),
      archivos: plan.capitulos,
    });
  }

  const construccionCubreMuestra =
    plan.construccion.todo || plan.construccion.archivos.includes(PRUEBA_CONSTRUCCION_PRINCIPAL);
  if (plan.muestra && !construccionCubreMuestra) {
    pasos.push({
      clase: 'muestra',
      nombre: 'muestra',
      detalle: 'guía de componentes',
    });
  }

  if (plan.navegador.length > 0) {
    pasos.push({
      clase: 'orden',
      nombre: 'navegador',
      detalle: cuenta(plan.navegador.length, 'prueba', 'pruebas'),
      programa: 'pnpm',
      argumentos: ['exec', 'playwright', 'test', '--workers=1', ...plan.navegador],
      entorno: { NODE_OPTIONS: '--disable-warning=ExperimentalWarning' },
    });
  }

  return pasos;
}

export function revisarGuardia(raiz: string, archivos: readonly string[]): readonly string[] {
  const defectos: string[] = [];
  for (const ruta of archivos) {
    const absoluta = join(raiz, ruta);
    if (!existsSync(absoluta)) continue;
    const contenido = readFileSync(absoluta);
    const binario = contenido.subarray(0, BYTES_DE_SONDEO).includes(0);
    for (const defecto of defectosDePublicacion({
      ruta,
      bytes: statSync(absoluta).size,
      texto: binario ? null : contenido.toString('utf8'),
    })) {
      defectos.push(`${ruta}: ${defecto}`);
    }
  }
  return defectos;
}

export function formatearDuracion(ms: number): string {
  const milisegundos = Math.round(ms);
  if (milisegundos < 1000) return `${milisegundos} ms`;
  return `${(Math.round(ms / 100) / 10).toFixed(1).replace('.', ',')} s`;
}

const DISPARA_ASTRO_SYNC = new Set(['src/content.config.ts', 'astro.config.ts']);

/** Si hace falta regenerar `.astro/types.d.ts` antes de pasar `tsc` o `astro check`. */
export function necesitaAstroSync(cambios: Estados, plan: Plan, tiposGenerados: boolean): boolean {
  const usaTiposAstro = plan.tipos || plan.astro.todo || plan.astro.archivos.length > 0;
  if (!usaTiposAstro) return false;
  if (!tiposGenerados) return true;
  return [...cambios.presentes, ...cambios.borrados].some((ruta) => DISPARA_ASTRO_SYNC.has(ruta));
}

function leerGrafoDelRepositorio(raiz: string, ejecutar: Git): Grafo {
  const salida = ejecutar(['ls-files', '--cached', '--others', '--exclude-standard', '-z']) ?? '';
  const rutas = salida.split('\0').filter((ruta) => ruta !== '' && existsSync(join(raiz, ruta)));
  const textos = new Map<string, string>();
  const otros: string[] = [];
  for (const ruta of rutas) {
    if (CODIGO_GRAFO.test(ruta) && !IGNORADOS_GRAFO.some((prefijo) => ruta.startsWith(prefijo))) {
      textos.set(ruta, readFileSync(join(raiz, ruta), 'utf8'));
    } else {
      otros.push(ruta);
    }
  }
  return crearGrafo(textos, leerAlias(paquete.imports), otros);
}

async function construirLibroMinimo(
  nombre: string,
  capitulos: Readonly<Record<string, string>>,
): Promise<boolean> {
  const { bien, registro } = await construir(nombre, capitulos);
  const conAvisos = /\[(?:WARN|ERROR)\]/u.test(registro);
  if (!bien || conAvisos) {
    console.error(registro.trim());
    return false;
  }
  return true;
}

async function ejecutarPaso(raiz: string, paso: Paso): Promise<boolean> {
  if (paso.clase === 'guardia') {
    const defectos = revisarGuardia(raiz, paso.archivos);
    for (const defecto of defectos) console.error(`✗ ${defecto}`);
    return defectos.length === 0;
  }
  if (paso.clase === 'capitulos') {
    const mapa: Record<string, string> = {};
    for (const ruta of paso.archivos) {
      const relativa = ruta.replace(/^contenido\//u, '');
      mapa[relativa] = readFileSync(join(raiz, ruta), 'utf8');
    }
    return construirLibroMinimo('rapido-capitulos', mapa);
  }
  if (paso.clase === 'muestra') {
    const guia = readFileSync(join(raiz, 'docs/guias/componentes/README.md'), 'utf8');
    const ejemplos = [...guia.matchAll(/^```mdx\n(.*?)^```$/gmsu)].map(([, texto = '']) => texto).join('\n');
    return construirLibroMinimo('rapido-muestra', { 'v1/guia.mdx': ejemplos });
  }
  const { status } = spawnSync(paso.programa, paso.argumentos, {
    cwd: raiz,
    stdio: 'inherit',
    env: paso.entorno === undefined ? process.env : { ...process.env, ...paso.entorno },
  });
  return status === 0;
}

async function principal(): Promise<void> {
  const { values } = parseArgs({
    options: {
      desde: { type: 'string' },
      plan: { type: 'boolean', default: false },
      arreglar: { type: 'boolean', default: false },
    },
  });

  const ejecutarGit = gitEn(RAIZ);
  const base = buscarBase(ejecutarGit, values.desde);
  if (base === null) {
    console.error(
      values.desde === undefined
        ? '✗ No se encontró ninguna base de comparación en git'
        : `✗ No existe la referencia «${values.desde}»`,
    );
    process.exitCode = 1;
    return;
  }

  const cambios = leerCambios(ejecutarGit, base.base);
  const grafo = leerGrafoDelRepositorio(RAIZ, ejecutarGit);
  const plan = planificar(cambios, grafo);
  const pasos = ordenesDelPlan(plan, { arreglar: values.arreglar });

  if (pasos.length === 0) {
    console.log(`✓ Nada que comprobar desde ${base.ref}`);
    return;
  }

  if (values.plan) {
    console.log(`Base: ${base.ref} (${base.propios} commits propios)`);
    for (const paso of pasos) console.log(`· ${paso.nombre}: ${paso.detalle}`);
    return;
  }

  mkdirSync(join(RAIZ, '.cache'), { recursive: true });
  if (necesitaAstroSync(cambios, plan, existsSync(join(RAIZ, '.astro/types.d.ts')))) {
    const sync = spawnSync('pnpm', ['exec', 'astro', 'sync'], { cwd: RAIZ, stdio: 'inherit' });
    if (sync.status !== 0) {
      process.exitCode = sync.status ?? 1;
      return;
    }
  }

  const inicioTotal = performance.now();
  for (const paso of pasos) {
    const inicio = performance.now();
    const bien = await ejecutarPaso(RAIZ, paso);
    const tiempo = formatearDuracion(performance.now() - inicio);
    if (!bien) {
      console.error(`✗ ${paso.nombre} (${paso.detalle}, ${tiempo})`);
      process.exitCode = 1;
      return;
    }
    console.log(`✓ ${paso.nombre} (${paso.detalle}, ${tiempo})`);
  }
  console.log(`✓ Todo en verde (${formatearDuracion(performance.now() - inicioTotal)})`);
}

const esPrincipal =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  await principal();
}
