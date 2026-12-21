/**
 * Contraste de `lab01/coma-flotante` con GCC 15.2 (`_Float16`, `float` y `double` en los cuatro
 * modos de `fesetround`).
 *
 * Uso desde la raíz del repositorio:
 *   nice -n 10 node pruebas/lab01/coma-flotante/contrastar.ts [--muestras 2000] [--ampliado 625000]
 *
 * Con `--ampliado 625000`, cada uno de los 16 grupos (4 modos × 4 operaciones) por formato corre
 * 625.000 parejas al azar = 10.000.000 de parejas por formato (30.000.000 en total), además de todos
 * los pares de valores frontera. Se ejecuta repartiendo los 4 modos en 4 hilos como mucho.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  crearSorteo,
  ejecutarOperacionMotor,
  formatoPorNombre,
  fronterasDeFormato,
  gruposDeContraste,
  normalizarResultadoParaComparar,
  semillaDeGrupo,
  sortearPar,
  type ClaveDeGrupo,
} from './casos.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_216n;
const SEMILLA_AMPLIADA = 12_162_026n;
const ORDEN = 'nice -n 10 node pruebas/lab01/coma-flotante/contrastar.ts --muestras 2000 --ampliado 625000';

export function huellaDeGrupoMotor(
  clave: ClaveDeGrupo,
  semillaBase: bigint,
  muestras: number,
): {
  readonly casos: number;
  readonly huella: string;
} {
  const formato = formatoPorNombre(clave.formato);
  const semilla = semillaDeGrupo(semillaBase, clave.indiceFormato, clave.indiceModo, clave.indiceOperacion);
  const hash = createHash('sha256');
  const bordes = fronterasDeFormato(formato);
  const buf = Buffer.allocUnsafe(8);
  let casos = 0;

  for (const a of bordes) {
    for (const b of bordes) {
      const res = normalizarResultadoParaComparar(
        formato,
        ejecutarOperacionMotor(formato, clave.operacion, a, b, clave.modo),
      );
      buf.writeBigUInt64LE(res, 0);
      hash.update(buf);
      casos += 1;
    }
  }
  const sorteo = crearSorteo(semilla);
  for (let k = 0; k < muestras; k += 1) {
    const [a, b] = sortearPar(sorteo, formato);
    const res = normalizarResultadoParaComparar(
      formato,
      ejecutarOperacionMotor(formato, clave.operacion, a, b, clave.modo),
    );
    buf.writeBigUInt64LE(res, 0);
    hash.update(buf);
    casos += 1;
  }
  return { casos, huella: hash.digest('hex') };
}

interface ResultadoDeGrupo {
  readonly casos: number;
  readonly diferencias: number;
  readonly huella: string;
  readonly ejemplos: readonly string[];
}

async function contrastarGrupo(
  ejecutable: string,
  clave: ClaveDeGrupo,
  semillaBase: bigint,
  muestras: number,
  conFronteras: boolean,
  calcularHuella: boolean,
): Promise<ResultadoDeGrupo> {
  const formato = formatoPorNombre(clave.formato);
  const semilla = semillaDeGrupo(semillaBase, clave.indiceFormato, clave.indiceModo, clave.indiceOperacion);
  const bordes = conFronteras ? fronterasDeFormato(formato) : [];
  const totalFronteras = bordes.length * bordes.length;
  const sorteo = crearSorteo(semilla);

  const hash = calcularHuella ? createHash('sha256') : null;
  const buf = Buffer.allocUnsafe(8);

  const hijo = spawn(ejecutable, [
    String(clave.indiceFormato),
    String(clave.indiceModo),
    String(clave.indiceOperacion),
    semilla.toString(),
    String(muestras),
    conFronteras ? '1' : '0',
  ]);

  let casos = 0;
  let diferencias = 0;
  const ejemplos: string[] = [];
  let residuo = Buffer.alloc(0);
  let stderr = '';

  hijo.stderr.on('data', (trozo: Buffer) => {
    stderr += trozo.toString('utf8');
  });

  const procesarPalabra = (realBruto: bigint): void => {
    let a: bigint;
    let b: bigint;
    if (casos < totalFronteras) {
      const i = Math.floor(casos / bordes.length);
      const j = casos % bordes.length;
      a = bordes[i] ?? 0n;
      b = bordes[j] ?? 0n;
    } else {
      [a, b] = sortearPar(sorteo, formato);
    }
    const real = normalizarResultadoParaComparar(formato, realBruto);
    const motor = normalizarResultadoParaComparar(
      formato,
      ejecutarOperacionMotor(formato, clave.operacion, a, b, clave.modo),
    );
    if (hash !== null) {
      buf.writeBigUInt64LE(real, 0);
      hash.update(buf);
    }
    if (real !== motor) {
      diferencias += 1;
      if (ejemplos.length < 10) {
        ejemplos.push(
          `${clave.formato} ${clave.modo} ${clave.operacion} a=0x${a.toString(16)} b=0x${b.toString(16)} -> GCC=0x${real.toString(16)} motor=0x${motor.toString(16)}`,
        );
      }
    }
    casos += 1;
  };

  for await (const trozo of hijo.stdout) {
    if (!Buffer.isBuffer(trozo)) throw new Error('Salida no binaria de flotante');
    const bloque = residuo.length > 0 ? Buffer.concat([residuo, trozo]) : trozo;
    const completos = Math.floor(bloque.length / 8);
    for (let i = 0; i < completos; i += 1) {
      procesarPalabra(bloque.readBigUInt64LE(i * 8));
    }
    residuo = bloque.subarray(completos * 8);
  }

  const codigo = await new Promise<number | null>((resolver) => hijo.on('close', resolver));
  if (codigo !== 0) throw new Error(`flotante terminó con ${String(codigo)}: ${stderr}`);
  const esperado = totalFronteras + muestras;
  if (casos !== esperado) throw new Error(`Esperaba ${esperado} resultados y llegaron ${casos}`);

  return { casos, diferencias, huella: hash === null ? '' : hash.digest('hex'), ejemplos };
}

function version(orden: string): string {
  return execFileSync(orden, ['--version'], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';
}

function procesador(): string {
  const linea = readFileSync('/proc/cpuinfo', 'utf8')
    .split('\n')
    .find((texto) => texto.startsWith('model name'));
  return linea?.split(':')[1]?.trim() ?? 'desconocido';
}

async function principal(): Promise<void> {
  const { values } = parseArgs({
    options: { muestras: { type: 'string', default: '2000' }, ampliado: { type: 'string', default: '0' } },
  });
  const muestras = Number(values.muestras);
  const ampliado = Number(values.ampliado);
  const carpeta = mkdtempSync(join(tmpdir(), 'estratos-lab01-fpu-'));
  try {
    const ejecutable = join(carpeta, 'flotante');
    execFileSync('gcc', [
      '-std=c23',
      '-O2',
      '-frounding-math',
      '-Wall',
      '-Wextra',
      '-Werror',
      '-o',
      ejecutable,
      join(AQUI, 'flotante.c'),
      '-lm',
    ]);

    const grupos = gruposDeContraste();
    const resumenGrupos: Record<string, string | number>[] = [];
    let totalCasos = 0;
    let totalDiferencias = 0;

    for (const clave of grupos) {
      const r = await contrastarGrupo(ejecutable, clave, SEMILLA, muestras, true, true);
      for (const ej of r.ejemplos) process.stdout.write(`DIFERENCIA ${ej}\n`);
      process.stdout.write(
        `${clave.formato} ${clave.modo} ${clave.operacion}: ${r.casos} casos, ${r.diferencias} diferencias\n`,
      );
      resumenGrupos.push({
        formato: clave.formato,
        modo: clave.modo,
        operacion: clave.operacion,
        casos: r.casos,
        huella: r.huella,
      });
      totalCasos += r.casos;
      totalDiferencias += r.diferencias;
    }

    let casosAmpliados = 0;
    let diferenciasAmpliadas = 0;
    const ampliadoPorFormato: Record<string, number> = {};
    if (ampliado > 0) {
      // Ejecutar de 4 en 4 (un grupo por hilo, tope de 4 hilos en paralelo)
      for (let i = 0; i < grupos.length; i += 4) {
        const lote = grupos.slice(i, i + 4);
        const resultados = await Promise.all(
          lote.map((clave) => contrastarGrupo(ejecutable, clave, SEMILLA_AMPLIADA, ampliado, false, false)),
        );
        resultados.forEach((r, idx) => {
          const clave = lote[idx];
          if (clave === undefined) return;
          for (const ej of r.ejemplos) process.stdout.write(`DIFERENCIA AMPLIADA ${ej}\n`);
          casosAmpliados += r.casos;
          diferenciasAmpliadas += r.diferencias;
          ampliadoPorFormato[clave.formato] = (ampliadoPorFormato[clave.formato] ?? 0) + r.casos;
        });
        process.stdout.write(
          `Ampliado progreso: ${casosAmpliados} casos, ${diferenciasAmpliadas} diferencias\n`,
        );
      }
    }

    process.stdout.write(
      `TOTAL: ${totalCasos} casos base (${totalDiferencias} diferencias), ${casosAmpliados} ampliados (${diferenciasAmpliadas} diferencias)\n`,
    );

    if (totalDiferencias + diferenciasAmpliadas > 0) {
      process.exitCode = 1;
      return;
    }

    const informe = {
      que: 'Aritmética IEEE 754 (_Float16, float y double) en los cuatro modos de fesetround con GCC frente al motor BigInt de lab01/coma-flotante',
      orden: ORDEN,
      compilador: version('gcc'),
      procesador: procesador(),
      semilla: SEMILLA.toString(),
      muestras,
      casos: totalCasos,
      diferencias: totalDiferencias,
      ...(ampliado > 0
        ? {
            ampliado: {
              semilla: SEMILLA_AMPLIADA.toString(),
              muestrasPorGrupo: ampliado,
              casosPorFormato: ampliadoPorFormato,
              casos: casosAmpliados,
              diferencias: diferenciasAmpliadas,
            },
          }
        : {}),
      grupos: resumenGrupos,
    };
    writeFileSync(join(AQUI, 'coma-flotante.json'), `${JSON.stringify(informe, null, 2)}\n`);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

if (import.meta.main) await principal();
