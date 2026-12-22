/**
 * Prueba de mutación con umbral por archivo.
 *
 *   node herramientas/calidad/mutacion.ts                        todo el dominio y la capa de aplicación
 *   node herramientas/calidad/mutacion.ts --desde origin/main    solo lo que ha cambiado desde ahí
 *   node herramientas/calidad/mutacion.ts src/domain/texto       solo esas carpetas o archivos
 *
 * Con `--parte 2/5` muta la segunda de cinco partes: la CI lanza todas a la vez.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { mutables, mutablesDesde, pesar } from './elegir.ts';
import { mesasAfectadasPor } from './mesas-afectadas.ts';
import { porDebajo, puntuar, UMBRAL_POR_ARCHIVO } from './puntuacion.ts';
import { leerParte, repartir } from './reparto.ts';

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
  },
});

function elegidos(): readonly string[] {
  if (values.desde !== undefined) return mutablesDesde(values.desde);
  const todos = mutables();
  return positionals.length === 0
    ? todos
    : todos.filter((ruta) => positionals.some((parte) => ruta === parte || ruta.startsWith(`${parte}/`)));
}

function deEstaParte(rutas: readonly string[]): readonly string[] {
  if (values.parte === undefined) return rutas;
  const { parte, de } = leerParte(values.parte);
  return repartir(rutas.map(pesar), de)[parte - 1] ?? [];
}

const archivos = deEstaParte(elegidos());
if (archivos.length === 0) {
  console.log('✓ No hay lógica que mutar');
  process.exit(0);
}

const opciones = ['exec', 'stryker', 'run', '--force', '--mutate', archivos.join(',')];
if (values.concurrencia !== undefined) opciones.push('--concurrency', values.concurrencia);
const { status } = spawnSync('pnpm', opciones, {
  stdio: 'inherit',
  env: { ...process.env, MESAS_DE_LA_MUTACION: mesasAfectadasPor(archivos).join(',') },
});

const puntuaciones = puntuar(esquema.parse(JSON.parse(readFileSync(INFORME, 'utf8'))));
for (const { archivo, detectados, total, porcentaje } of puntuaciones) {
  if (total > 0) console.log(`${porcentaje.toFixed(1).padStart(6)} %  ${detectados}/${total}  ${archivo}`);
}
const flojos = porDebajo(puntuaciones, UMBRAL_POR_ARCHIVO);
if (flojos.length > 0) {
  console.error(
    `✗ ${flojos.length} archivos por debajo del ${UMBRAL_POR_ARCHIVO} %: ${flojos.map((f) => f.archivo).join(', ')}`,
  );
}
process.exitCode = flojos.length > 0 ? 1 : (status ?? 1);
