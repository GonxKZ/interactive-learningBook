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
  for (const [, linea = '0', mensaje = ''] of stderr.matchAll(
    /^[^\n:]+:(\d+):\d+: (?:fatal )?error: (.*)$/gmu,
  )) {
    if (!errores.has(Number(linea))) errores.set(Number(linea), mensaje);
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
