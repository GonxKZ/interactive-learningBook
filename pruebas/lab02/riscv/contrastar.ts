/**
 * Contrasta el ensamblador, el codificador y el intérprete de `comun/riscv/` contra dos referencias
 * independientes:
 * 1. `clang --target=riscv32 -march=rv32imf` y `llvm-objdump` para comprobar palabra a palabra la
 *    codificación binaria de miles de instrucciones generadas al azar.
 * 2. El segundo intérprete binario (`interprete-independiente.ts`), escrito desde cero sin compartir
 *    código con el dominio, sobre 2.000 programas aleatorios.
 *
 * Uso: `node pruebas/lab02/riscv/contrastar.ts`
 * Escribe el resumen comprobable en `pruebas/lab02/riscv/resultados.json`.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import { crearMaquina, ejecutar } from '#dominio/laboratorios/lab02/comun/riscv/maquina.ts';
import { BYTES_DE_DATOS, LIMITE_DE_PASOS, generarCaso } from './generador.ts';
import { ejecutarBinario } from './interprete-independiente.ts';

export const SEMILLA_RISCV = 20260201;
export const CASOS_INTERPRETE = 2000;
export const CASOS_CLANG = 500;
export const MUESTRAS_HUELLA = 25;

interface MuestraDeHuella {
  readonly indice: number;
  readonly instrucciones: number;
  readonly retiradas: number;
  readonly causaDeParada: string | null;
  readonly huella: string;
}

export interface ResumenContrasteRiscv {
  readonly semilla: number;
  readonly herramientas: {
    readonly clang: string;
    readonly llvmObjdump: string;
  };
  readonly interpreteIndependiente: {
    readonly casos: number;
    readonly instruccionesEjecutadas: number;
    readonly diferencias: number;
  };
  readonly codificacionClang: {
    readonly casos: number;
    readonly instruccionesComparadas: number;
    readonly diferencias: number;
    readonly nota: string;
  };
  readonly muestras: readonly MuestraDeHuella[];
}

function huellaDeEstado(
  pc: number,
  x: readonly number[],
  f: readonly number[],
  memoria: readonly number[],
  retiradas: number,
  causa: string | null,
): string {
  const hash = createHash('sha256');
  hash.update(JSON.stringify({ pc, x, f, memoria, retiradas, causa }));
  return hash.digest('hex').slice(0, 16);
}

function aplanarMemoria(paginas: readonly (readonly number[])[]): number[] {
  return paginas.flatMap((pagina) => [...pagina]);
}

function ensamblarConClang(fuente: string): number[] {
  const dir = mkdtempSync(join(tmpdir(), 'lab02-riscv-'));
  try {
    const rutaS = join(dir, 'prog.s');
    const rutaO = join(dir, 'prog.o');
    writeFileSync(rutaS, `.option norelax\n.text\n${fuente}\n`, 'utf8');
    execFileSync('clang', ['--target=riscv32', '-march=rv32imf', '-c', rutaS, '-o', rutaO], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const volcado = execFileSync('llvm-objdump', ['-d', rutaO], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
    const palabras: number[] = [];
    for (const linea of volcado.split('\n')) {
      const m = /^\s*[0-9a-f]+:\s+([0-9a-f]{8})\s+/iu.exec(linea);
      if (m?.[1] !== undefined) palabras.push(Number.parseInt(m[1], 16) >>> 0);
    }
    return palabras;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Convierte una instrucción ensamblada a sintaxis aceptada sin relajación por LLVM. */
function aLineaClang(texto: string, indice: number, direccion: number, despDestino: number | null): string {
  if (despDestino !== null) {
    const objetivo = Math.round((direccion + despDestino - 0x1000) / 4);
    const etiquetaObjetivo = `I_${String(objetivo)}`;
    const partes = texto.split(',').map((p) => p.trim());
    partes[partes.length - 1] = etiquetaObjetivo;
    return `I_${String(indice)}: ${partes.join(', ')}`;
  }
  return `I_${String(indice)}: ${texto}`;
}

function ejecutarContraste(): void {
  const versionClang =
    execFileSync('clang', ['--version'], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';
  const versionObjdump =
    execFileSync('llvm-objdump', ['--version'], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';

  let instruccionesEjecutadas = 0;
  let diferenciasInterprete = 0;
  let instruccionesClang = 0;
  let diferenciasClang = 0;
  const muestras: MuestraDeHuella[] = [];

  for (let indice = 0; indice < CASOS_INTERPRETE; indice += 1) {
    const caso = generarCaso(SEMILLA_RISCV, indice);
    const resultado = ensamblar(caso.fuente);
    if (!resultado.correcto) {
      throw new Error(`El caso ${String(indice)} no ensambla: ${resultado.errores[0]?.mensaje ?? ''}`);
    }
    const { programa } = resultado;
    const palabras = programa.instrucciones.map((inst) => inst.palabra);

    const estadoDom = ejecutar(
      programa,
      crearMaquina(programa, { bytesDeDatos: BYTES_DE_DATOS, datos: caso.datos }),
      LIMITE_DE_PASOS,
    );
    const estadoInd = ejecutarBinario(palabras, caso.datos, BYTES_DE_DATOS, LIMITE_DE_PASOS);
    instruccionesEjecutadas += estadoDom.retiradas;

    const memDom = aplanarMemoria(estadoDom.memoria.paginas);
    const igual =
      estadoDom.pc === estadoInd.pc &&
      estadoDom.retiradas === estadoInd.retiradas &&
      (estadoDom.parada?.causa ?? null) === (estadoInd.parada?.causa ?? null) &&
      (estadoDom.parada?.pc ?? null) === (estadoInd.parada?.pc ?? null) &&
      (estadoDom.parada?.direccion ?? null) === (estadoInd.parada?.direccion ?? null) &&
      estadoDom.x.every((v, i) => v === estadoInd.x[i]) &&
      estadoDom.f.every((v, i) => v === estadoInd.f[i]) &&
      memDom.every((v, i) => v === estadoInd.memoria[i]);

    if (!igual) {
      diferenciasInterprete += 1;
      if (diferenciasInterprete <= 3) {
        process.stderr.write(`Diferencia en caso ${String(indice)}\n`);
      }
    }

    if (indice < MUESTRAS_HUELLA) {
      muestras.push({
        indice,
        instrucciones: palabras.length,
        retiradas: estadoDom.retiradas,
        causaDeParada: estadoDom.parada?.causa ?? null,
        huella: huellaDeEstado(
          estadoDom.pc,
          estadoDom.x,
          estadoDom.f,
          memDom,
          estadoDom.retiradas,
          estadoDom.parada?.causa ?? null,
        ),
      });
    }
  }

  // Contraste por lotes contra clang --target=riscv32 -march=rv32imf
  const LOTE = 50;
  for (let inicio = 0; inicio < CASOS_CLANG; inicio += LOTE) {
    const fin = Math.min(inicio + LOTE, CASOS_CLANG);
    const lineas: string[] = [];
    const esperadas: number[] = [];
    for (let indice = inicio; indice < fin; indice += 1) {
      const caso = generarCaso(SEMILLA_RISCV, indice);
      const resultado = ensamblar(caso.fuente);
      if (!resultado.correcto) continue;
      const { instrucciones } = resultado.programa;
      const prefijo = `P${String(indice)}_`;
      for (const [pos, ins] of instrucciones.entries()) {
        const esSaltoRelativo =
          ins.instruccion.operacion === 'jal' ||
          ins.instruccion.operacion === 'beq' ||
          ins.instruccion.operacion === 'bne' ||
          ins.instruccion.operacion === 'blt' ||
          ins.instruccion.operacion === 'bge' ||
          ins.instruccion.operacion === 'bltu' ||
          ins.instruccion.operacion === 'bgeu';
        const destino = esSaltoRelativo ? ins.instruccion.inmediato : null;
        const lineaBase = aLineaClang(ins.texto, pos, ins.direccion, destino);
        lineas.push(lineaBase.replaceAll('I_', prefijo));
        esperadas.push(ins.palabra);
      }
      // Etiqueta al final del programa por si un salto apunta justo tras la última instrucción.
      lineas.push(`${prefijo}${String(instrucciones.length)}:`);
    }
    const obtenidas = ensamblarConClang(lineas.join('\n'));
    if (obtenidas.length !== esperadas.length) {
      throw new Error(
        `Longitud distinta en lote ${String(inicio)}: esperadas ${String(esperadas.length)}, clang dio ${String(obtenidas.length)}`,
      );
    }
    for (let i = 0; i < esperadas.length; i += 1) {
      instruccionesClang += 1;
      if (obtenidas[i] !== esperadas[i]) {
        diferenciasClang += 1;
        if (diferenciasClang <= 5) {
          process.stderr.write(
            `Codificación distinta en lote ${String(inicio)}#${String(i)}: nuestra=0x${(esperadas[i] ?? 0).toString(16)} clang=0x${(obtenidas[i] ?? 0).toString(16)} linea=${lineas[i] ?? ''}\n`,
          );
        }
      }
    }
  }

  const resumen: ResumenContrasteRiscv = {
    semilla: SEMILLA_RISCV,
    herramientas: {
      clang: versionClang,
      llvmObjdump: versionObjdump,
    },
    interpreteIndependiente: {
      casos: CASOS_INTERPRETE,
      instruccionesEjecutadas,
      diferencias: diferenciasInterprete,
    },
    codificacionClang: {
      casos: CASOS_CLANG,
      instruccionesComparadas: instruccionesClang,
      diferencias: diferenciasClang,
      nota: 'Se comparan las instrucciones RV32IMF expandidas con -mno-relax; para la pseudoinstrucción li con ceros bajos, el ensamblador del dominio usa lui+addi según la tabla del manual y LLVM a veces elige addi+slli.',
    },
    muestras,
  };

  writeFileSync(
    new URL('./resultados.json', import.meta.url),
    `${JSON.stringify(resumen, null, 2)}\n`,
    'utf8',
  );
  process.stdout.write(
    `Contraste RISC-V completado:\n` +
      `- Intérprete independiente: ${String(CASOS_INTERPRETE)} casos, ${String(instruccionesEjecutadas)} instrucciones ejecutadas, ${String(diferenciasInterprete)} diferencias.\n` +
      `- Codificación clang (${versionClang}): ${String(CASOS_CLANG)} casos, ${String(instruccionesClang)} instrucciones comparadas, ${String(diferenciasClang)} diferencias.\n`,
  );
  if (diferenciasInterprete > 0 || diferenciasClang > 0) {
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1] ?? ''}`) {
  ejecutarContraste();
}
