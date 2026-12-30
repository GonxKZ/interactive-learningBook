/**
 * Prueba de mutación con umbral por archivo.
 *
 *   node herramientas/calidad/mutacion.ts                        todo el dominio y la capa de aplicación
 *   node herramientas/calidad/mutacion.ts --desde origin/main    solo lo que ha cambiado desde ahí
 *   node herramientas/calidad/mutacion.ts src/domain/texto       solo esas carpetas o archivos
 *
 * Se muta carpeta a carpeta, cada una con sus pruebas (`pruebas-cercanas.ts`). Con `--parte 2/5` se hace la segunda de cinco
 * partes: la CI lanza todas a la vez. `--todo` hace las partes más grandes, para medir de una vez el libro entero.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { LIMITES, LIMITES_DE_TODO, mutables, mutablesDesde, pesar } from './elegir.ts';
import { mesasAfectadasPor } from './mesas-afectadas.ts';
import type { Puntuacion } from './puntuacion.ts';
import { porDebajo, puntuar, UMBRAL_POR_ARCHIVO } from './puntuacion.ts';
import { pruebasCercanasA } from './pruebas-cercanas.ts';
import type { Tanda } from './reparto.ts';
import { leerParte, repartirEnTrabajos } from './reparto.ts';

const INFORME = 'reports/mutacion/informe.json';
const esquema = z.object({
  files: z.record(z.string(), z.object({ mutants: z.array(z.object({ status: z.string() })) })),
});

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    desde: { type: 'string' },
    concurrencia: { type: 'string' },
    parte: { type: 'string' },
    todo: { type: 'boolean', default: false },
  },
});

function elegidos(): readonly string[] {
  if (values.desde !== undefined) return mutablesDesde(values.desde);
  const todos = mutables();
  return positionals.length === 0
    ? todos
    : todos.filter((ruta) => positionals.some((parte) => ruta === parte || ruta.startsWith(`${parte}/`)));
}

function deEstaParte(rutas: readonly string[]): readonly Tanda[] {
  const trabajos = repartirEnTrabajos(rutas.map(pesar), values.todo ? LIMITES_DE_TODO : LIMITES);
  if (values.parte === undefined) return trabajos.flat();
  const { parte, de } = leerParte(values.parte);
  if (de !== trabajos.length) throw new Error(`Son ${trabajos.length} partes, y se pide una de ${de}`);
  return trabajos[parte - 1] ?? [];
}

/** Lo que ha salido en cada archivo de la tanda, o `null` si Stryker no ha llegado a medir. */
function medir({ rutas }: Tanda, lugar: number): readonly Puntuacion[] | null {
  rmSync(INFORME, { force: true });
  const mesas = mesasAfectadasPor(rutas);
  const opciones = ['exec', 'stryker', 'run', '--force', '--mutate', rutas.join(',')];
  if (values.concurrencia !== undefined) opciones.push('--concurrency', values.concurrencia);
  spawnSync('pnpm', opciones, {
    stdio: 'inherit',
    env: {
      ...process.env,
      MESAS_DE_LA_MUTACION: mesas.join(','),
      PRUEBAS_DE_LA_MUTACION: pruebasCercanasA(rutas, mesas).join(','),
    },
  });
  if (!existsSync(INFORME)) return null;
  const puntuaciones = puntuar(esquema.parse(JSON.parse(readFileSync(INFORME, 'utf8'))));
  renameSync(INFORME, INFORME.replace('.json', `-${lugar + 1}.json`));
  return puntuaciones;
}

const tandas = deEstaParte(elegidos());
if (tandas.length === 0) {
  console.log('✓ No hay lógica que mutar');
  process.exit(0);
}

const flojos: string[] = [];
const sinMedir: string[] = [];
tandas.forEach((tanda, lugar) => {
  console.log(`— ${lugar + 1} de ${tandas.length}: ${tanda.rutas.length} archivos, ${tanda.peso} líneas`);
  const puntuaciones = medir(tanda, lugar);
  if (puntuaciones === null) {
    sinMedir.push(...tanda.rutas);
    return;
  }
  for (const { archivo, detectados, total, porcentaje } of puntuaciones) {
    if (total > 0) console.log(`${porcentaje.toFixed(1).padStart(6)} %  ${detectados}/${total}  ${archivo}`);
  }
  flojos.push(
    ...porDebajo(puntuaciones, UMBRAL_POR_ARCHIVO).map(
      ({ archivo, porcentaje }) => `${archivo} (${porcentaje.toFixed(1)} %)`,
    ),
  );
});

if (flojos.length > 0) {
  console.error(
    `✗ ${flojos.length} archivos por debajo del ${UMBRAL_POR_ARCHIVO} %:\n  ${flojos.join('\n  ')}`,
  );
}
if (sinMedir.length > 0) {
  console.error(`✗ ${sinMedir.length} archivos sin medir:\n  ${sinMedir.join('\n  ')}`);
}
if (flojos.length === 0 && sinMedir.length === 0) console.log('✓ Todos llegan');
process.exitCode = flojos.length + sinMedir.length > 0 ? 1 : 0;
