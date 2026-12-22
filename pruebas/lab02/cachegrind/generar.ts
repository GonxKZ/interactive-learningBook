/**
 * Contraste reproducible del motor `cache.ts` contra Valgrind Lackey y Cachegrind.
 *
 * Compila los seis programas de `programas/*.c` como binarios estáticos sin biblioteca C
 * (`-O2 -nostdlib -static -no-pie`) para eliminar ruido del cargador dinámico y ASLR, graba su traza
 * de memoria con `valgrind --tool=lackey --trace-mem=yes`, ejecuta `valgrind --tool=cachegrind
 * --cache-sim=yes` con seis geometrías de L1d, comprueba coincidencia uno a uno con `cache.ts` y
 * guarda la evidencia en `resultados.json`.
 *
 * Uso:
 *   node pruebas/lab02/cachegrind/generar.ts
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Acceso, ConfiguracionDeCache, TipoDeAcceso } from '#dominio/laboratorios/lab02/comun/cache.ts';

export interface GeometriaDeContraste {
  readonly nombre: string;
  readonly bytes: number;
  readonly vias: number;
  readonly bytesPorLinea: number;
}

export interface MedidasCachegrind {
  readonly geometria: string;
  readonly dRefs: number;
  readonly dr: number;
  readonly dw: number;
  readonly d1Misses: number;
  readonly d1mr: number;
  readonly d1mw: number;
}

export interface ProgramaContrastado {
  readonly nombre: string;
  readonly descripcion: string;
  readonly traza: readonly string[];
  readonly medidas: readonly MedidasCachegrind[];
}

export interface ContrasteCachegrind {
  readonly herramienta: string;
  readonly compilador: string;
  readonly opcionesCompilacion: string;
  readonly notaCruces: string;
  readonly geometrias: readonly GeometriaDeContraste[];
  readonly programas: readonly ProgramaContrastado[];
}

const CARPETA = dirname(fileURLToPath(import.meta.url));
const OPCIONES_GCC = ['-O2', '-nostdlib', '-static', '-no-pie'] as const;

const GEOMETRIAS: readonly GeometriaDeContraste[] = [
  { nombre: '512B-1via-32B', bytes: 512, vias: 1, bytesPorLinea: 32 },
  { nombre: '1KiB-2vias-32B', bytes: 1024, vias: 2, bytesPorLinea: 32 },
  { nombre: '2KiB-1via-64B', bytes: 2048, vias: 1, bytesPorLinea: 64 },
  { nombre: '2KiB-4vias-64B', bytes: 2048, vias: 4, bytesPorLinea: 64 },
  { nombre: '4KiB-4vias-128B', bytes: 4096, vias: 4, bytesPorLinea: 128 },
  { nombre: '32KiB-8vias-64B-zen4', bytes: 32_768, vias: 8, bytesPorLinea: 64 },
];

const PROGRAMAS: readonly { readonly nombre: string; readonly descripcion: string }[] = [
  { nombre: 'filas', descripcion: 'Recorrido por filas de una matriz 32x32 de enteros de 32 bits.' },
  { nombre: 'columnas', descripcion: 'Escritura por filas y lectura por columnas en 32x32 enteros.' },
  { nombre: 'conflictos', descripcion: 'Accesos separados 512 B para provocar conflictos por conjunto.' },
  {
    nombre: 'persecucion',
    descripcion: 'Persecución de punteros con barajado de Sattolo en 128 nodos de 64 B.',
  },
  { nombre: 'teselas', descripcion: 'Transposición por teselas 8x8 de una matriz 32x32.' },
  {
    nombre: 'cruces',
    descripcion: 'Cargas, escrituras y modificaciones sin alinear cruzando bordes de 32, 64 y 128 B.',
  },
];

function ejecutar(orden: string, argumentos: readonly string[]): string {
  return execFileSync(orden, argumentos, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function ejecutarStderr(orden: string, argumentos: readonly string[]): string {
  const resultado = spawnSync(orden, argumentos, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (resultado.status !== 0) {
    throw new Error(`Fallo al ejecutar ${orden}: ${resultado.stderr}`);
  }
  return resultado.stderr;
}

function numero(texto: string): number {
  return Number(texto.replaceAll(',', ''));
}

function analizarTrazaLackey(salida: string): readonly string[] {
  const lineas: string[] = [];
  for (const linea of salida.split('\n')) {
    const coincidencia = /^ ([LSM]) ([0-9a-f]+),(\d+)$/u.exec(linea);
    if (coincidencia === null) continue;
    const [, letra, hex, bytes] = coincidencia;
    if (letra !== undefined && hex !== undefined && bytes !== undefined) {
      lineas.push(`${letra}:${hex}:${bytes}`);
    }
  }
  return lineas;
}

export function decodificarTraza(traza: readonly string[]): readonly Acceso[] {
  return traza.map((linea) => {
    const [letra, hex, bytesTexto] = linea.split(':');
    const tipo: TipoDeAcceso = letra === 'L' ? 'lectura' : letra === 'S' ? 'escritura' : 'modificacion';
    return {
      tipo,
      direccion: Number.parseInt(hex ?? '0', 16),
      bytes: Number(bytesTexto ?? '1'),
    };
  });
}

function analizarResumenCachegrind(salida: string, geometria: string): MedidasCachegrind {
  const dRefsMatch = /D refs:\s+([\d,]+)\s+\(\s*([\d,]+)\s+rd\s+\+\s*([\d,]+)\s+wr\)/u.exec(salida);
  const d1Match = /D1\s+misses:\s+([\d,]+)\s+\(\s*([\d,]+)\s+rd\s+\+\s*([\d,]+)\s+wr\)/u.exec(salida);
  if (dRefsMatch === null || d1Match === null) {
    throw new Error(`No se pudo leer la salida de cachegrind para ${geometria}:\n${salida}`);
  }
  return {
    geometria,
    dRefs: numero(dRefsMatch[1] ?? '0'),
    dr: numero(dRefsMatch[2] ?? '0'),
    dw: numero(dRefsMatch[3] ?? '0'),
    d1Misses: numero(d1Match[1] ?? '0'),
    d1mr: numero(d1Match[2] ?? '0'),
    d1mw: numero(d1Match[3] ?? '0'),
  };
}

function simular(
  geometria: GeometriaDeContraste,
  accesos: readonly Acceso[],
): {
  readonly dRefs: number;
  readonly dr: number;
  readonly dw: number;
  readonly d1Misses: number;
  readonly d1mr: number;
  readonly d1mw: number;
} {
  const configuracion: ConfiguracionDeCache = {
    niveles: [
      {
        nombre: 'D1',
        bytes: geometria.bytes,
        vias: geometria.vias,
        bytesPorLinea: geometria.bytesPorLinea,
        reemplazo: 'lru',
        escritura: 'diferida',
        reservaEnEscritura: true,
      },
    ],
    semilla: 1,
    clasificar: false,
  };
  const { estado, ocurridos } = recorrer(configuracion, crearCache(configuracion), accesos);
  let dr = 0;
  let dw = 0;
  let d1mr = 0;
  let d1mw = 0;
  accesos.forEach((acceso, indice) => {
    const fallo = ocurridos[indice]?.fallo === true;
    if (acceso.tipo === 'escritura') {
      dw += 1;
      if (fallo) d1mw += 1;
    } else {
      dr += 1;
      if (fallo) d1mr += 1;
    }
  });
  return {
    dRefs: estado.cuentas.accesos,
    dr,
    dw,
    d1Misses: estado.cuentas.fallos,
    d1mr,
    d1mw,
  };
}

function principal(): void {
  const herramienta = ejecutar('valgrind', ['--version']).trim();
  const compilador = (ejecutar('gcc', ['--version']).split('\n')[0] ?? '').trim();
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-cachegrind-'));
  try {
    const programas: ProgramaContrastado[] = [];
    for (const { nombre, descripcion } of PROGRAMAS) {
      const fuente = join(CARPETA, 'programas', `${nombre}.c`);
      const binario = join(temporal, nombre);
      ejecutar('gcc', [...OPCIONES_GCC, fuente, '-o', binario]);
      const trazaSalida = ejecutarStderr('valgrind', ['--tool=lackey', '--trace-mem=yes', binario]);
      const traza = analizarTrazaLackey(trazaSalida);
      const accesos = decodificarTraza(traza);
      const medidas: MedidasCachegrind[] = [];
      for (const geometria of GEOMETRIAS) {
        const llBytes = Math.max(geometria.bytes * 4, 65_536);
        const cgOut = join(temporal, `${nombre}-${geometria.nombre}.out`);
        const salidaCg = ejecutarStderr('valgrind', [
          '--tool=cachegrind',
          '--cache-sim=yes',
          `--I1=${geometria.bytes},${geometria.vias},${geometria.bytesPorLinea}`,
          `--D1=${geometria.bytes},${geometria.vias},${geometria.bytesPorLinea}`,
          `--LL=${llBytes},8,${geometria.bytesPorLinea}`,
          `--cachegrind-out-file=${cgOut}`,
          binario,
        ]);
        const real = analizarResumenCachegrind(salidaCg, geometria.nombre);
        const modelo = simular(geometria, accesos);
        if (
          real.dRefs !== modelo.dRefs ||
          real.dr !== modelo.dr ||
          real.dw !== modelo.dw ||
          real.d1Misses !== modelo.d1Misses ||
          real.d1mr !== modelo.d1mr ||
          real.d1mw !== modelo.d1mw
        ) {
          throw new Error(
            `Desajuste en ${nombre} (${geometria.nombre}): ` +
              `real=${JSON.stringify(real)} modelo=${JSON.stringify(modelo)}`,
          );
        }
        medidas.push(real);
      }
      programas.push({ nombre, descripcion, traza, medidas });
      process.stdout.write(
        `✓ ${nombre}: ${traza.length} accesos, ${medidas.length}/${medidas.length} geometrías exactas\n`,
      );
    }

    const resultado: ContrasteCachegrind = {
      herramienta,
      compilador,
      opcionesCompilacion: OPCIONES_GCC.join(' '),
      notaCruces:
        'Igual que cachegrind (manual de Valgrind 3.26, §5.8.1), cada acceso que cruza un borde de línea ' +
        'consulta las líneas que toca en orden de dirección, cuenta como un solo acceso y falla si falla ' +
        'alguna de sus líneas. Las modificaciones en memoria (M de lackey) cuentan como una lectura en Dr ' +
        'y D1mr y actualizan la línea como escritura diferida con reserva.',
      geometrias: GEOMETRIAS,
      programas,
    };
    writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`, 'utf8');
    process.stdout.write('Guardado pruebas/lab02/cachegrind/resultados.json\n');
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal();
}
