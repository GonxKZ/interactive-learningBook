/** Los dos jueces: compilan un archivo y dicen qué líneas no aceptan. */
import { execFile } from 'node:child_process';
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

/**
 * Compila y devuelve los errores por línea. No le importa que falle: es lo que se mide. Cuando construye
 * algunos tipos imposibles, GCC se queda sin saber la línea y solo dice el nombre: se busca por él.
 */
export async function compilar(
  orden: readonly string[],
  extra: readonly string[],
  archivo: string,
): Promise<{ salida: string; errores: Map<number | string, string>; falla: boolean }> {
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
  return { salida: stdout, errores, falla };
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
