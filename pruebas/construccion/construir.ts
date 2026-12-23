/** Construye un libro pequeño, con los capítulos que se le den, y devuelve lo que ha salido. */
import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { unaVezPorTanda } from './una-vez.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
/** El turno de quien construye en este árbol. */
export const TURNO = join(RAIZ, '.cache', 'turno-de-construccion');

/** Como construye quien no tiene la biblioteca en disco: la integración continua y el sitio público. */
export const SIN_BIBLIOTECA = { BIBLIOTECA_RAIZ: '/no/existe' } as const;

export interface Construccion {
  readonly bien: boolean;
  /**
   * Los avisos y los errores, cada uno con su detalle, sin las miles de líneas de páginas publicadas.
   * Vacío si no hay ninguno. Es lo que tiene que enseñar una prueba que falla.
   */
  readonly avisos: string;
  /** Todo lo que ha escrito Astro, sin colores. */
  readonly registro: string;
  /** Contenido de un archivo del sitio: «libro/muestra/index.html». */
  readonly leer: (ruta: string) => Promise<string>;
}

/** Lo que se apunta de una construcción. Los archivos se quedan en su carpeta. */
const APUNTADO = z.object({ bien: z.boolean(), avisos: z.string(), registro: z.string() });
type Apuntado = z.infer<typeof APUNTADO>;

/** Cada mensaje de Astro empieza por la hora. Lo que no la lleva es el detalle del anterior. */
const MENSAJE = /(?=\d{2}:\d{2}:\d{2} )/u;
const LINEAS_FINALES = 40;

export function avisosDe(registro: string, errores: string, bien: boolean): string {
  const avisos = registro
    .split(MENSAJE)
    .filter((mensaje) => /^\S+ \[(?:WARN|ERROR)\]/u.test(mensaje))
    .map((mensaje) => mensaje.trimEnd());
  // Si el proceso cae por una excepción sin recoger, la escribe Node y no lleva la marca de Astro.
  if (!bien && !avisos.some((aviso) => aviso.includes('[ERROR]'))) {
    avisos.push(errores.trimEnd().split('\n').slice(-LINEAS_FINALES).join('\n'));
  }
  return avisos.join('\n');
}

/**
 * Astro escribe la lista de capítulos en `.astro/`, en la raíz, y la vuelve a leer mientras construye. No
 * deja ponerla en otro sitio, así que dos construcciones a la vez en un mismo árbol se cambian los
 * capítulos. Por eso cada una espera su turno, venga de la prueba que venga. Lo toma el proceso que
 * construye, y no la prueba: si a la prueba se le acaba el tiempo, la construcción sigue en marcha.
 *
 * `entorno` se suma a las variables de siempre. Con `SIN_BIBLIOTECA` sale lo mismo en cualquier máquina.
 *
 * En Playwright, varios procesos que piden el mismo libro con el mismo nombre comparten una sola construcción.
 */
export async function construir(
  nombre: string,
  capitulos: Readonly<Record<string, string>>,
  entorno: Readonly<Record<string, string>> = {},
): Promise<Construccion> {
  const carpeta = join('.cache', 'construccion', nombre);
  const tanda = process.env['ESTRATOS_TANDA'];
  const hecho = await unaVezPorTanda(
    {
      archivo: join(RAIZ, `${carpeta}.json`),
      pedido: [capitulos, entorno],
      ...(tanda === undefined ? {} : { tanda }),
    },
    APUNTADO,
    () => construirDeVerdad(carpeta, capitulos, entorno),
  );
  return { ...hecho, leer: (ruta) => readFile(join(RAIZ, carpeta, 'dist', ruta), 'utf8') };
}

async function construirDeVerdad(
  carpeta: string,
  capitulos: Readonly<Record<string, string>>,
  entorno: Readonly<Record<string, string>>,
): Promise<Apuntado> {
  await rm(join(RAIZ, carpeta), { recursive: true, force: true });
  for (const [ruta, texto] of Object.entries(capitulos)) {
    const archivo = join(RAIZ, carpeta, 'capitulos', ruta);
    await mkdir(dirname(archivo), { recursive: true });
    await writeFile(archivo, texto);
  }
  const opciones = { root: RAIZ, outDir: join(carpeta, 'dist'), cacheDir: join(carpeta, 'cache') };
  const orden = [
    "import { build } from 'astro';",
    `import { conTurno } from ${JSON.stringify(new URL('./turno.ts', import.meta.url).href)};`,
    `await conTurno(${JSON.stringify(TURNO)}, () => build(${JSON.stringify(opciones)}));`,
  ].join('\n');
  const proceso = spawn(process.execPath, ['--input-type=module', '--eval', orden], {
    cwd: RAIZ,
    env: {
      PATH: process.env['PATH'],
      HOME: process.env['HOME'],
      ASTRO_TELEMETRY_DISABLED: '1',
      NO_COLOR: '1',
      ESTRATOS_CAPITULOS: `./${join(carpeta, 'capitulos')}`,
      ...entorno,
    },
  });
  let registro = '';
  let errores = '';
  proceso.stdout.setEncoding('utf8').on('data', (trozo: string) => {
    registro += trozo;
  });
  proceso.stderr.setEncoding('utf8').on('data', (trozo: string) => {
    registro += trozo;
    errores += trozo;
  });
  const codigo = await new Promise<number | null>((listo, fallo) => {
    proceso.on('error', fallo).on('close', listo);
  });
  const bien = codigo === 0;
  return { bien, registro, avisos: avisosDe(registro, errores, bien) };
}
