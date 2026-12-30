/** Los dos jueces: compilan un archivo y dicen qué líneas no aceptan. */
import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';

export const correr = promisify(execFile);

export const COMPILADORES = {
  cpp: { clang: ['clang++', '-std=c++23'], gcc: ['g++', '-std=c++23', '-fmax-errors=0'] },
  c: { clang: ['clang', '-x', 'c', '-std=c23'], gcc: ['gcc', '-x', 'c', '-std=c23', '-fmax-errors=0'] },
} as const;
const AVISOS = ['-pedantic-errors', '-fsyntax-only'];

/**
 * La línea del archivo de la que es cada error. Los que salen en un archivo de la biblioteca son de la línea que
 * la usa: GCC la dice antes («required from here») y Clang después («requested here»).
 */
function erroresPorLinea(stderr: string, archivo: string): readonly (readonly [number, string])[] {
  const errores: (readonly [number, string])[] = [];
  let desde = 0;
  let ajeno: string | null = null;
  for (const renglon of stderr.split('\n')) {
    const [, ruta, linea = '0', resto = ''] = /^([^\n:]+):(\d+):\d+: *(.*)$/u.exec(renglon) ?? [];
    const suya = ruta === archivo;
    const mensaje = /^(?:fatal )?error: (.*)$/u.exec(resto)?.[1];
    if (mensaje !== undefined) {
      if (suya) errores.push([Number(linea), mensaje]);
      else if (desde > 0) errores.push([desde, mensaje]);
      else ajeno = mensaje;
      desde = 0;
      if (suya) ajeno = null;
    } else if (suya && resto.includes('required from')) desde = Number(linea);
    else if (suya && ajeno !== null && resto.includes('requested here')) {
      errores.push([Number(linea), ajeno]);
      ajeno = null;
    }
  }
  return errores;
}

interface Compilado {
  readonly salida: string;
  readonly errores: Map<number | string, string>;
  readonly falla: boolean;
  /** La línea en la que GCC deja de mirar: «confused by earlier errors, bailing out». */
  readonly seRinde: number | null;
}

/** Cada función de prueba va en una línea, y quitarla no cambia las demás. */
const DE_PRUEBA = /^void t\d+\(\)/u;

/**
 * Lo mismo que `compilar`, hasta el final. Con muchos errores, GCC a veces se rinde a mitad del archivo y de lo
 * que queda no dice nada, como si compilara. Aquí se le vuelve a dar desde esa línea.
 */
export async function compilarEntero(
  orden: readonly string[],
  extra: readonly string[],
  archivo: string,
): Promise<Compilado> {
  let suyo = await compilar(orden, extra, archivo);
  const errores = new Map(suyo.errores);
  const lineas = (await readFile(archivo, 'utf8')).split('\n');
  let anterior = 0;
  while (suyo.seRinde !== null) {
    const donde = suyo.seRinde;
    // Si se rinde dos veces en la misma línea, el problema es ella.
    const desde = donde === anterior ? donde + 1 : donde;
    if (donde === anterior) errores.set(donde, 'se rinde');
    else errores.delete(donde);
    anterior = donde;
    const resto = `${archivo}.resto.cpp`;
    const texto = lineas.map((linea, cual) => (cual + 1 < desde && DE_PRUEBA.test(linea) ? '' : linea));
    await writeFile(resto, texto.join('\n'));
    suyo = await compilar(orden, extra, resto);
    for (const [linea, mensaje] of suyo.errores) if (!errores.has(linea)) errores.set(linea, mensaje);
  }
  return { ...suyo, errores };
}

/**
 * Compila y devuelve los errores por línea. No le importa que falle: es lo que se mide. Cuando construye
 * algunos tipos imposibles, GCC se queda sin saber la línea y solo dice el nombre: se busca por él.
 */
export async function compilar(
  orden: readonly string[],
  extra: readonly string[],
  archivo: string,
): Promise<Compilado> {
  const [programa = '', ...opciones] = orden;
  const argumentos = [...opciones, ...AVISOS, ...extra, archivo];
  let falla = false;
  const { stdout, stderr } = await correr(programa, argumentos, {
    maxBuffer: 2 ** 30,
    env: { ...process.env, LC_ALL: 'C' },
  }).catch((error: unknown) => {
    if (error instanceof Error && 'stdout' in error && 'stderr' in error) {
      falla = true;
      return { stdout: String(error.stdout), stderr: String(error.stderr) };
    }
    throw error;
  });
  const errores = new Map<number | string, string>();
  for (const [, mensaje = ''] of stderr.matchAll(/^cc1(?:plus)?: error: (.*)$/gmu)) {
    const nombre = /'(d\d+)'/u.exec(mensaje)?.[1];
    if (nombre !== undefined) errores.set(nombre, mensaje);
  }
  for (const [linea, mensaje] of erroresPorLinea(stderr, archivo)) {
    if (!errores.has(linea)) errores.set(linea, mensaje);
  }
  const [, donde] = /^[^\n:]+:(\d+): confused by earlier errors, bailing out$/mu.exec(stderr) ?? [];
  return { salida: stdout, errores, falla, seRinde: donde === undefined ? null : Number(donde) };
}

export async function version(programa: string): Promise<string> {
  const { stdout } = await correr(programa, ['--version']);
  return stdout.split('\n')[0] ?? '';
}

/** Reparte los lotes entre unos pocos hilos, para no quitarle la máquina a nadie. */
export async function porLotes<Resultado>(
  cuantos: number,
  hilos: number,
  hacer: (numero: number) => Promise<Resultado>,
): Promise<Resultado[]> {
  const resultados: Resultado[] = [];
  let siguiente = 0;
  await Promise.all(
    Array.from({ length: hilos }, async () => {
      for (;;) {
        const numero = siguiente;
        siguiente += 1;
        if (numero >= cuantos) return;
        resultados[numero] = await hacer(numero);
      }
    }),
  );
  return resultados;
}
