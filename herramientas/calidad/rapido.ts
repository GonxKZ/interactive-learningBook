/**
 * Lo mismo que `pnpm verificar` y lo que además hace la CI con el libro, sin repetir lo que ya pasó con el mismo
 * contenido. Si aquí sale todo en verde, cada comprobación ha pasado alguna vez con exactamente lo que
 * hay ahora en cada archivo del que depende.
 *
 *   pnpm rapido                comprueba lo que haga falta
 *   pnpm rapido --plan         dice qué comprobaría
 *   pnpm rapido --arreglar     da formato antes de empezar
 *   pnpm rapido --sin-memoria  lo comprueba todo, y lo anota
 *   pnpm rapido --sin-libro    deja sin hacer lo que construye páginas, dice qué falta y sale con 2
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import paquete from '../../package.json' with { type: 'json' };
import { huellaDe, leerArbol, resumir, tocadoDesde } from './rapido/arbol.ts';
import { navegador, pruebas } from './rapido/con-pruebas.ts';
import { ASTRO, ejecutar, PRETTIER, RAIZ, TEMPORAL, TSC, VITEST } from './rapido/ejecutar.ts';
import { abrirMemoria } from './rapido/memoria.ts';
import type { Memoria } from './rapido/memoria.ts';
import { DEL_LIBRO, enCuantasFilas } from './rapido/pasos.ts';
import type { Paso } from './rapido/pasos.ts';
import { estilo, formato } from './rapido/por-archivos.ts';
import {
  claveDeAstro,
  claveDeConstruccion,
  claveDelContenido,
  claveDelSitio,
  claveDeSincronia,
  claveDeTipos,
  leerProyecto,
  yaMiradoEnAstro,
} from './rapido/proyecto.ts';
import type { Proyecto } from './rapido/proyecto.ts';
import { deUna } from './rapido/tarea.ts';
import type { Entera, Orden, Tarea } from './rapido/tarea.ts';

const compilar = (configuracion: string, apuntes: string): Orden => ({
  argumentos: [
    TSC,
    '--noEmit',
    '-p',
    configuracion,
    '--incremental',
    '--tsBuildInfoFile',
    join(TEMPORAL, apuntes),
  ],
});

const esDelNucleo = (ruta: string): boolean => /^src\/(?:domain|application)\//u.test(ruta);

function planificar(proyecto: Proyecto, memoria: Memoria): Readonly<Record<Paso, Tarea>> {
  const entera = (tarea: Entera): Tarea => deUna(proyecto, memoria, tarea);
  return {
    guardia: entera({
      nombre: 'guardia',
      clave: resumir([proyecto.entorno, proyecto.arbol.todo]),
      ordenes: [{ argumentos: ['herramientas/repo/guardia-publicacion.ts'] }],
    }),
    'formato:comprobar': formato(proyecto, memoria),
    'tipos:dominio': entera({
      nombre: 'tipos:dominio',
      clave: claveDeTipos(proyecto, esDelNucleo),
      ordenes: [compilar('tsconfig.dominio.json', 'dominio.tsbuildinfo')],
    }),
    'tipos:app': entera({
      nombre: 'tipos:app',
      clave: claveDeTipos(proyecto, () => true),
      ordenes: [compilar('tsconfig.json', 'app.tsbuildinfo')],
    }),
    'tipos:astro': entera({
      nombre: 'tipos:astro',
      clave: claveDeAstro(proyecto),
      // La sincronización ya está hecha, y a la vez que ESLint no se puede repetir.
      ordenes: [{ argumentos: [ASTRO, 'check', '--noSync', '--minimumFailingSeverity', 'warning'] }],
      sobra: (ruta) => yaMiradoEnAstro(proyecto, ruta),
    }),
    lint: estilo(proyecto, memoria),
    'pruebas:cobertura': pruebas(proyecto, memoria),
    'contenido:comprobar': entera({
      nombre: 'contenido:comprobar',
      clave: claveDelContenido(proyecto),
      ordenes: [{ argumentos: ['herramientas/contenido/comprobar.ts'] }],
    }),
    build: entera({
      nombre: 'build',
      clave: claveDelSitio(proyecto),
      // En otra carpeta, para no pisar el sitio que alguien esté mirando.
      ordenes: [
        { argumentos: [ASTRO, 'build', '--force', '--outDir', '.cache/rapido/libro/dist'] },
        { argumentos: [join(RAIZ, 'herramientas/busqueda/indexar.ts')], carpeta: join(TEMPORAL, 'libro') },
      ],
    }),
    'pruebas:construccion': entera({
      nombre: 'pruebas:construccion',
      clave: claveDeConstruccion(proyecto),
      ordenes: [
        { argumentos: [VITEST, 'run', '--allowOnly=false', '--config=vitest.construccion.config.ts'] },
      ],
    }),
    navegador: navegador(proyecto, memoria),
  };
}

/** Los tipos del contenido los genera Astro, y los leen `tsc`, `astro check` y ESLint. */
async function sincronizar(proyecto: Proyecto): Promise<boolean> {
  const marca = join(TEMPORAL, 'sincronia');
  const clave = claveDeSincronia(proyecto);
  const alDia =
    existsSync(join(RAIZ, '.astro/types.d.ts')) && existsSync(marca) && readFileSync(marca, 'utf8') === clave;
  if (alDia) return true;
  const { bien, texto } = await ejecutar([ASTRO, 'sync']);
  if (bien) writeFileSync(marca, clave);
  else console.error(texto.trim());
  return bien;
}

export function formatearDuracion(ms: number): string {
  const milisegundos = Math.round(ms);
  if (milisegundos < 1000) return `${milisegundos} ms`;
  return `${(Math.round(ms / 100) / 10).toFixed(1).replace('.', ',')} s`;
}

/** Si alguien guarda un archivo mientras se comprueba, no se sabe qué versión pasó. */
function sinCambios(antes: Proyecto, desde: number): boolean {
  const ahora = leerArbol(RAIZ);
  const cambiadas = [...new Set([...ahora.huellas.keys(), ...antes.arbol.huellas.keys()])].filter(
    (ruta) => huellaDe(ahora, ruta) !== antes.arbol.huellas.get(ruta) || tocadoDesde(join(RAIZ, ruta), desde),
  );
  if (cambiadas.length === 0 && ahora.todo === antes.arbol.todo) return true;
  const cuales = cambiadas.slice(0, 5).join(', ') || 'el commit';
  console.error(`✗ Algo ha cambiado mientras se comprobaba, y no vale: ${cuales}. Vuelve a lanzarlo.`);
  return false;
}

async function recorrer(
  proyecto: Proyecto,
  desde: number,
  memoria: Memoria,
  fila: readonly Tarea[],
): Promise<boolean> {
  let bien = true;
  for (const tarea of fila) {
    if (tarea.hecha) {
      console.log(`· ${tarea.nombre}: ya pasó con este contenido`);
      continue;
    }
    const inicio = performance.now();
    const resultado = await tarea.hacer();
    const tiempo = formatearDuracion(performance.now() - inicio);
    if (!sinCambios(proyecto, desde)) return false;
    resultado.anotar(memoria);
    if (resultado.bien) {
      console.log(`✓ ${tarea.nombre} (${tarea.detalle}, ${tiempo})`);
    } else {
      bien = false;
      console.error(`${resultado.texto.trim()}\n✗ ${tarea.nombre} (${tarea.detalle}, ${tiempo})`);
    }
  }
  return bien;
}

function memoriaCompartida(): Memoria {
  const comun = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
    cwd: RAIZ,
    encoding: 'utf8',
  });
  return abrirMemoria(join(comun.trim(), 'estratos-comprobado'));
}

/** Con qué sale: 0 si todo está en verde, 1 si algo falla y 2 si lo hecho está bien y falta algo por comprobar. */
async function principal(): Promise<0 | 1 | 2> {
  const { values: opciones } = parseArgs({
    options: {
      plan: { type: 'boolean', default: false },
      arreglar: { type: 'boolean', default: false },
      'sin-memoria': { type: 'boolean', default: false },
      'sin-libro': { type: 'boolean', default: false },
    },
  });
  const inicio = performance.now();
  mkdirSync(TEMPORAL, { recursive: true });
  const leer = (): Proyecto => leerProyecto(leerArbol(RAIZ), paquete.imports);
  if (opciones.arreglar) await ejecutar([PRETTIER, '--write', '--log-level=warn', '.']);
  if (!opciones.plan && !(await sincronizar(leer()))) return 1;

  const guardada = memoriaCompartida();
  const memoria = opciones['sin-memoria'] ? { ...guardada, vale: () => false, trazas: () => [] } : guardada;
  const desde = Date.now();
  const proyecto = leer();
  const tareas = planificar(proyecto, memoria);
  if (opciones.plan) {
    for (const { nombre, detalle, hecha } of Object.values(tareas)) {
      console.log(hecha ? `· ${nombre}: nada` : `→ ${nombre}: ${detalle}`);
    }
    return 0;
  }
  const aparte = [...(opciones['sin-libro'] ? DEL_LIBRO : [])].filter((paso) => !tareas[paso].hecha);
  const resultados = await Promise.all(
    enCuantasFilas(availableParallelism()).map((fila) =>
      recorrer(
        proyecto,
        desde,
        memoria,
        fila.filter((paso) => !aparte.includes(paso)).map((paso) => tareas[paso]),
      ),
    ),
  );
  const bien = resultados.every((resultado) => resultado);
  memoria.podar();
  const tiempo = formatearDuracion(performance.now() - inicio);
  if (!bien) {
    console.error(`✗ Hay algo que arreglar (${tiempo})`);
    return 1;
  }
  if (aparte.length > 0) {
    console.error(`Falta por comprobar ${aparte.join(', ')}. Lo demás está en verde (${tiempo}).`);
    return 2;
  }
  console.log(`✓ Todo en verde (${tiempo})`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await principal();
