/** Construye un libro pequeño, con los capítulos que se le den, y devuelve lo que ha salido. */
import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

export interface Construccion {
  readonly bien: boolean;
  /** Todo lo que ha escrito Astro, sin colores. */
  readonly registro: string;
  /** Contenido de un archivo del sitio: «libro/muestra/index.html». */
  readonly leer: (ruta: string) => Promise<string>;
}

/**
 * Astro guarda cosas en `.astro/` mientras construye, así que en un mismo árbol de trabajo las
 * construcciones van de una en una.
 */
export async function construir(
  nombre: string,
  capitulos: Readonly<Record<string, string>>,
): Promise<Construccion> {
  const carpeta = join('.cache', 'construccion', nombre);
  await rm(join(RAIZ, carpeta), { recursive: true, force: true });
  for (const [ruta, texto] of Object.entries(capitulos)) {
    const archivo = join(RAIZ, carpeta, 'capitulos', ruta);
    await mkdir(dirname(archivo), { recursive: true });
    await writeFile(archivo, texto);
  }
  const opciones = { root: RAIZ, outDir: join(carpeta, 'dist'), cacheDir: join(carpeta, 'cache') };
  const orden = `import { build } from 'astro'; await build(${JSON.stringify(opciones)});`;
  const proceso = spawn(process.execPath, ['--input-type=module', '--eval', orden], {
    cwd: RAIZ,
    env: {
      PATH: process.env['PATH'],
      HOME: process.env['HOME'],
      ASTRO_TELEMETRY_DISABLED: '1',
      NO_COLOR: '1',
      ESTRATOS_CAPITULOS: `./${join(carpeta, 'capitulos')}`,
      // `pnpm rapido` apunta qué lee cada prueba, y tiene que ver también lo que lee esta construcción.
      ...(process.env['ESTRATOS_TESTIGO'] === undefined
        ? {}
        : {
            ESTRATOS_TESTIGO: process.env['ESTRATOS_TESTIGO'],
            NODE_OPTIONS: process.env['NODE_OPTIONS'],
          }),
    },
  });
  const trozos: string[] = [];
  for (const flujo of [proceso.stdout, proceso.stderr]) {
    flujo.setEncoding('utf8').on('data', (trozo: string) => trozos.push(trozo));
  }
  const codigo = await new Promise<number | null>((listo, fallo) => {
    proceso.on('error', fallo).on('close', listo);
  });
  return {
    bien: codigo === 0,
    registro: trozos.join(''),
    leer: (ruta) => readFile(join(RAIZ, carpeta, 'dist', ruta), 'utf8'),
  };
}
