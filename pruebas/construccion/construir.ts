/** Construye un libro pequeño, con los capítulos que se le den, y devuelve lo que ha salido. */
import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
 */
export async function construir(
  nombre: string,
  capitulos: Readonly<Record<string, string>>,
  entorno: Readonly<Record<string, string>> = {},
): Promise<Construccion> {
  const carpeta = join('.cache', 'construccion', nombre);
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
      // `pnpm rapido` apunta qué lee cada prueba, y tiene que ver también lo que lee esta construcción.
      ...(process.env['ESTRATOS_TESTIGO'] === undefined
        ? {}
        : {
            ESTRATOS_TESTIGO: process.env['ESTRATOS_TESTIGO'],
            NODE_OPTIONS: process.env['NODE_OPTIONS'],
          }),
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
  return {
    bien,
    registro,
    avisos: avisosDe(registro, errores, bien),
    leer: (ruta) => readFile(join(RAIZ, carpeta, 'dist', ruta), 'utf8'),
  };
}
