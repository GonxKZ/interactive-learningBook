/**
 * Versiones de las herramientas, preguntadas dentro del aislamiento: las mismas que ve el ejemplo.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ejecutarAislado } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';

interface Pregunta {
  readonly orden: string;
  /** La línea de la respuesta que dice la versión. Por omisión, la primera que no está vacía. */
  readonly linea?: RegExp;
}

const PREGUNTAS: Readonly<Record<string, Pregunta>> = {
  gcc: { orden: 'gcc --version' },
  'g++': { orden: 'g++ --version' },
  cc: { orden: 'cc --version' },
  'c++': { orden: 'c++ --version' },
  clang: { orden: 'clang --version' },
  'clang++': { orden: 'clang++ --version' },
  rustc: { orden: 'rustc --version' },
  cargo: { orden: 'cargo --version' },
  javac: { orden: 'javac -version' },
  java: { orden: 'java -version' },
  python3: { orden: 'python3 --version' },
  python: { orden: 'python --version' },
  node: { orden: 'node --version' },
  nvcc: { orden: 'nvcc --version', linea: /release/u },
  'compute-sanitizer': { orden: 'compute-sanitizer --version', linea: /Version/u },
  valgrind: { orden: 'valgrind --version' },
  lli: { orden: 'lli --version', linea: /LLVM version/u },
  llc: { orden: 'llc --version', linea: /LLVM version/u },
  opt: { orden: 'opt --version', linea: /LLVM version/u },
  as: { orden: 'as --version' },
  ld: { orden: 'ld --version' },
  gdb: { orden: 'gdb --version' },
  make: { orden: 'make --version' },
  cmake: { orden: 'cmake --version' },
  ninja: { orden: 'ninja --version' },
  bash: { orden: 'bash --version' },
  // Las que enseñan un archivo por dentro: su salida cambia de una versión a otra.
  javap: { orden: 'javap -version' },
  nm: { orden: 'nm --version' },
  objdump: { orden: 'objdump --version' },
  readelf: { orden: 'readelf --version' },
  'llvm-objdump': { orden: 'llvm-objdump --version', linea: /LLVM version/u },
  'llvm-mca': { orden: 'llvm-mca --version', linea: /LLVM version/u },
  cuobjdump: { orden: 'cuobjdump --version', linea: /release/u },
  nvdisasm: { orden: 'nvdisasm --version', linea: /release/u },
  strace: { orden: 'strace -V' },
  // La primera parte es la huella del arnés, que es de este repositorio y también decide el resultado.
  cortexm: { orden: 'cortexm --version' },
  miri: { orden: 'miri --version' },
  kani: { orden: 'kani --version' },
  vectores: { orden: 'vectores --version' },
  perf: { orden: 'perf --version' },
};

/** Lo que importa siempre: la biblioteca de C y el núcleo. */
const SIEMPRE: Readonly<Record<string, Pregunta>> = {
  glibc: { orden: 'ldd --version' },
  linux: { orden: 'uname -sr' },
};
const DE_GPU: Readonly<Record<string, Pregunta>> = {
  gpu: { orden: 'nvidia-smi --query-gpu=name,driver_version --format=csv,noheader' },
};

const conocidas = new Map<string, string>();

/** Las versiones de los programas nombrados que se sepan preguntar, más las que importan siempre. */
export async function versiones(
  entorno: Entorno,
  programas: readonly string[],
  gpu: boolean,
): Promise<Readonly<Record<string, string>>> {
  const preguntas = new Map<string, Pregunta>(Object.entries(SIEMPRE));
  for (const programa of programas) {
    const pregunta = PREGUNTAS[programa];
    if (pregunta !== undefined) preguntas.set(programa, pregunta);
  }
  if (gpu) for (const [nombre, pregunta] of Object.entries(DE_GPU)) preguntas.set(nombre, pregunta);

  const pendientes = [...preguntas].filter(([nombre]) => !conocidas.has(nombre));
  if (pendientes.length > 0) {
    const orden = pendientes
      .map(
        ([nombre, { orden: pregunta }]) =>
          `printf '\\n@@%s\\n' '${nombre}'; command -v ${pregunta.split(' ')[0] ?? nombre} >/dev/null && (${pregunta}) 2>&1 | head -n 20`,
      )
      .join('; ');
    const carpeta = await mkdtemp(join(tmpdir(), 'estratos-versiones-'));
    try {
      const { salida } = await ejecutarAislado(entorno, {
        carpeta,
        orden,
        segundos: 60,
        memoriaMiB: 1024,
        gpu,
      });
      for (const seccion of salida.split('\n@@').slice(1)) {
        const [nombre = '', ...lineas] = seccion.split('\n');
        const patron = preguntas.get(nombre)?.linea;
        const linea = lineas.find((una) => (patron === undefined ? una.trim() !== '' : patron.test(una)));
        if (linea !== undefined) conocidas.set(nombre, linea.trim());
      }
    } finally {
      await rm(carpeta, { recursive: true, force: true });
    }
  }
  return Object.fromEntries(
    [...preguntas.keys()].sort().flatMap((nombre) => {
      const version = conocidas.get(nombre);
      return version === undefined ? [] : [[nombre, version]];
    }),
  );
}
