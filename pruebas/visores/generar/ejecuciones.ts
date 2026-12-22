/**
 * Graba con GDB, línea a línea, los ejemplos de prueba cuyo manifiesto tiene la clave `ejecucion`, y
 * deja `ejecucion.json` junto a su `resultados.json`.
 *
 *   node pruebas/visores/generar/ejecuciones.ts [filtro]
 *
 * Como `ejemplos.ts`, es una versión reducida de lo que hará `pnpm ejecuciones`: sirve para diseñar y
 * probar el visor con programas que se han ejecutado de verdad. Cada ejemplo se compila en una carpeta
 * temporal con la orden `preparar` de su manifiesto y se sigue con `grabar.py`. `registro.c` apunta las
 * reservas y liberaciones de memoria dinámica.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { recortar } from '#ui/evidencia/codigo/fragmento.ts';
import { esquemaDeEjecucion, esquemaDeManifiesto } from '../esquemas.ts';
import { carpetaDeEjemplo, huellaDeEjemplo, idsDeEjemplos } from '../rutas.ts';

const AQUI = join(process.cwd(), 'pruebas', 'visores', 'generar');
const ENTORNO = { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: tmpdir(), LC_ALL: 'C.UTF-8', LANG: 'C.UTF-8' };
/** Por omisión, como en la evidencia del libro. */
const INSTANTES = 500;

function ejecutar(programa: string, argumentos: readonly string[], carpeta: string, extra = {}): string {
  const proceso = spawnSync(programa, argumentos, {
    cwd: carpeta,
    env: { ...ENTORNO, ...extra },
    encoding: 'utf8',
    timeout: 300_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (proceso.error !== undefined) throw proceso.error;
  if (proceso.status !== 0) {
    throw new Error(
      `${programa} ${argumentos.join(' ')} terminó con ${String(proceso.status)}:\n${proceso.stderr}`,
    );
  }
  return proceso.stdout;
}

const version = (orden: string, argumento: string): string =>
  ejecutar(orden, [argumento], tmpdir())
    .split('\n')
    .map((linea) => linea.trim())
    .find((linea) => /\d+\.\d+/u.test(linea)) ?? '';

function grabar(id: string, biblioteca: string): void {
  const origen = carpetaDeEjemplo(id);
  const manifiesto = esquemaDeManifiesto.parse(
    JSON.parse(readFileSync(join(origen, 'manifiesto.json'), 'utf8')),
  );
  const configuracion = manifiesto.ejecucion;
  if (configuracion === undefined) return;
  const carpeta = mkdtempSync(join(tmpdir(), 'visores-ejecucion-'));
  try {
    for (const archivo of manifiesto.archivos) copyFileSync(join(origen, archivo), join(carpeta, archivo));
    if (configuracion.preparar !== undefined) ejecutar('bash', ['-c', configuracion.preparar], carpeta);
    const lineas =
      configuracion.region === undefined
        ? {}
        : Object.fromEntries(
            manifiesto.archivos.flatMap((archivo) => {
              try {
                const trozo = recortar(readFileSync(join(origen, archivo), 'utf8'), configuracion.region);
                return [[archivo, trozo.lineas.map(({ numero }) => numero)]];
              } catch {
                return [];
              }
            }),
          );
    const GRABAR = JSON.stringify({
      programa: configuracion.programa,
      archivos: manifiesto.archivos,
      lineas,
      funciones: configuracion.funciones ?? [],
      limite: configuracion.instantes ?? INSTANTES,
      comentarios: configuracion.comentarios ?? [],
      biblioteca,
      registro: join(carpeta, '.memoria'),
      salida: join(carpeta, '.salida'),
      resultado: join(carpeta, '.grabacion.json'),
    });
    ejecutar('gdb', ['-nx', '-batch', '-x', join(AQUI, 'grabar.py')], carpeta, { GRABAR });
    const { instantes, desenlace } = z
      .strictObject({ instantes: z.unknown(), desenlace: z.unknown() })
      .parse(JSON.parse(readFileSync(join(carpeta, '.grabacion.json'), 'utf8')));
    const ejecucion = esquemaDeEjecucion.parse({
      id,
      huella: huellaDeEjemplo(id),
      generado: new Date().toISOString(),
      herramientas: { gcc: version('gcc', '-dumpfullversion'), gdb: version('gdb', '--version') },
      instantes,
      desenlace,
    });
    writeFileSync(join(origen, 'ejecucion.json'), `${JSON.stringify(ejecucion)}\n`);
    process.stdout.write(`✓ ${id}: ${ejecucion.instantes.length} instantes\n`);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

const filtro = process.argv[2] ?? '';
const taller = mkdtempSync(join(tmpdir(), 'visores-registro-'));
try {
  const biblioteca = join(taller, 'registro.so');
  ejecutar(
    'gcc',
    ['-std=c23', '-Wall', '-Wextra', '-O2', '-shared', '-fPIC', join(AQUI, 'registro.c'), '-o', biblioteca],
    taller,
  );
  for (const id of idsDeEjemplos().filter((uno) => uno.includes(filtro))) grabar(id, biblioteca);
} finally {
  rmSync(taller, { recursive: true, force: true });
}
