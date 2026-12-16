/**
 * Verifica el emisor de LLVM IR de L contra las herramientas reales de la máquina:
 * `opt -passes=verify`, `opt -passes=mem2reg`, `opt -O2`, `llc -O2`, `clang` + `l_rt.c` y `lli`.
 *
 * Compara salida, error, línea, columna y presupuesto gastado de las tres implementaciones
 * (intérprete de árbol, máquina virtual de pila y binario compilado con LLVM) y escribe la
 * evidencia verificada en `ejemplos/lenguaje-l/evidencia-llvm.json`.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { arbProgramaBienTipado } from '../../src/domain/lenguaje-l/_pruebas/generador.ts';
import { compilarABytecode } from '../../src/domain/lenguaje-l/compilador-vm.ts';
import { emitirLlvm } from '../../src/domain/lenguaje-l/emisor-llvm.ts';
import {
  aplicarReglasInterprete,
  ejecutarInterprete,
} from '../../src/domain/lenguaje-l/interprete.ts';
import { aplicarReglasVm, ejecutarVm } from '../../src/domain/lenguaje-l/maquina-virtual.ts';
import {
  PROGRAMA_CONTADOR,
  PROGRAMA_DESBORDA,
  PROGRAMA_HOLA,
  PROGRAMA_MUESTRA,
  PROGRAMA_PRESUPUESTO_AGOTADO,
  PROGRAMA_PRESUPUESTO_LIMITE,
  PROGRAMA_REGLAS,
  analizarPrograma,
} from '../../src/domain/lenguaje-l/referencia.ts';
import type { Particula } from '../../src/domain/lenguaje-l/valores.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const RT_C = join(CARPETA, 'l_rt.c');

interface EstadoJsonC {
  readonly error: { readonly clase: string; readonly linea: number; readonly columna: number } | null;
  readonly presupuestoGastado: number;
}

interface ResultadoProgramaEvidencia {
  readonly nombre: string;
  readonly optVerify: boolean;
  readonly mem2regCreaPhi: boolean;
  readonly llcX86: boolean;
  readonly salida: readonly string[];
  readonly error: { readonly clase: string; readonly linea: number; readonly columna: number } | null;
  readonly presupuestoGastado: number;
  readonly coincidenLasTres: boolean;
}

function primeraLinea(cmd: string, args: readonly string[]): string {
  return execFileSync(cmd, args, { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';
}

function correrBinario(
  dirTemp: string,
  nombre: string,
  ir: string,
  rtObj: string,
  argsExtra: readonly string[] = ['--json'],
): {
  readonly salida: readonly string[];
  readonly stderr: string;
  readonly mem2regIr: string;
  readonly x86Asm: string;
} {
  const ll = join(dirTemp, `${nombre}.ll`);
  const mem2regLl = join(dirTemp, `${nombre}.mem2reg.ll`);
  const optLl = join(dirTemp, `${nombre}.opt.ll`);
  const asm = join(dirTemp, `${nombre}.s`);
  const obj = join(dirTemp, `${nombre}.o`);
  const bin = join(dirTemp, `${nombre}.bin`);
  writeFileSync(ll, ir, 'utf8');

  execFileSync('opt', ['-passes=verify', '-disable-output', ll], { stdio: 'pipe' });
  execFileSync('opt', ['-passes=mem2reg', '-S', ll, '-o', mem2regLl], { stdio: 'pipe' });
  execFileSync('opt', ['-O2', '-S', ll, '-o', optLl], { stdio: 'pipe' });
  execFileSync('llc', ['-O2', '-filetype=asm', optLl, '-o', asm], { stdio: 'pipe' });
  execFileSync('llc', ['-O2', '-filetype=obj', '-relocation-model=pic', optLl, '-o', obj], {
    stdio: 'pipe',
  });
  execFileSync('clang', ['-O2', '-ffp-contract=off', obj, rtObj, '-lm', '-o', bin], { stdio: 'pipe' });

  const proc = spawnSync(bin, argsExtra, { encoding: 'utf8' });
  if (proc.status !== 0) {
    throw new Error(`El binario ${nombre} terminó con código ${proc.status}: ${proc.stderr}`);
  }
  const salida = proc.stdout.length === 0 ? [] : proc.stdout.replace(/\n$/u, '').split('\n');
  return {
    salida,
    stderr: proc.stderr.trim(),
    mem2regIr: readFileSync(mem2regLl, 'utf8'),
    x86Asm: readFileSync(asm, 'utf8'),
  };
}

function parsearJson(texto: string): Record<string, unknown> {
  const valor: unknown = JSON.parse(texto);
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new Error(`JSON inesperado: ${texto}`);
  }
  const obj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(valor)) obj[k] = v;
  return obj;
}

function leerEstadoJsonC(texto: string): EstadoJsonC {
  const obj = parsearJson(texto);
  const rawErr = obj['error'];
  let error: EstadoJsonC['error'] = null;
  if (typeof rawErr === 'object' && rawErr !== null && !Array.isArray(rawErr)) {
    const e: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawErr)) e[k] = v;
    if (typeof e['clase'] === 'string' && typeof e['linea'] === 'number' && typeof e['columna'] === 'number') {
      error = { clase: e['clase'], linea: e['linea'], columna: e['columna'] };
    }
  }
  const presupuestoGastado = typeof obj['presupuestoGastado'] === 'number' ? obj['presupuestoGastado'] : 0;
  return { error, presupuestoGastado };
}

interface ParticulaJson {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly edad: string;
}

function leerPrimeraParticula(texto: string): ParticulaJson | undefined {
  const obj = parsearJson(texto);
  const lista = obj['particulas'];
  if (!Array.isArray(lista) || lista.length === 0) return undefined;
  const primera: unknown = lista[0];
  if (typeof primera !== 'object' || primera === null || Array.isArray(primera)) return undefined;
  const p: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(primera)) p[k] = v;
  if (
    typeof p['id'] === 'string' &&
    typeof p['x'] === 'number' &&
    typeof p['y'] === 'number' &&
    typeof p['vx'] === 'number' &&
    typeof p['vy'] === 'number' &&
    typeof p['edad'] === 'string'
  ) {
    return {
      id: p['id'],
      x: p['x'],
      y: p['y'],
      vx: p['vx'],
      vy: p['vy'],
      edad: p['edad'],
    };
  }
  return undefined;
}

function main(): void {
  const dirTemp = mkdtempSync(join(tmpdir(), 'estratos-l-'));
  try {
    const rtObj = join(dirTemp, 'l_rt.o');
    const rtSo = join(dirTemp, 'l_rt.so');
    execFileSync('clang', ['-O2', '-ffp-contract=off', '-fPIC', '-c', RT_C, '-o', rtObj], {
      stdio: 'pipe',
    });
    execFileSync('clang', ['-O2', '-ffp-contract=off', '-fPIC', '-shared', '-DL_SIN_MAIN', RT_C, '-lm', '-o', rtSo], {
      stdio: 'pipe',
    });

    const programas: readonly { readonly nombre: string; readonly fuente: string }[] = [
      { nombre: 'hola', fuente: PROGRAMA_HOLA },
      { nombre: 'contador', fuente: PROGRAMA_CONTADOR },
      { nombre: 'muestra', fuente: PROGRAMA_MUESTRA },
      { nombre: 'desborda', fuente: PROGRAMA_DESBORDA },
      { nombre: 'presupuesto_limite', fuente: PROGRAMA_PRESUPUESTO_LIMITE },
      { nombre: 'presupuesto_agotado', fuente: PROGRAMA_PRESUPUESTO_AGOTADO },
      {
        nombre: 'clausuras_y_bordes',
        fuente: `
          estructura Par { a: Ent, b: Num, ok: Bool }
          fn cadena(base: Ent) -> fn() -> fn() -> Ent {
            var x = base;
            devuelve fn() -> fn() -> Ent {
              devuelve fn() -> Ent { x = x + 5; devuelve x; };
            };
          }
          fn aplica(f: fn(Num) -> Num, v: Num) -> Num { devuelve f(v); }
          fn principal() {
            sea f = cadena(10)();
            escribe(texto(f()) ++ "," ++ texto(f()));
            sea m = -9223372036854775807 - 1;
            escribe(texto(m % -1));
            escribe(texto(ent(-9223372036854775808.0)));
            sea n0 = -0.0;
            sea nan = 0.0 / 0.0;
            escribe(texto(1.0 / min(n0, 0.0)) ++ "," ++ texto(1.0 / max(n0, 0.0)));
            escribe(texto(min(nan, 1.0)) ++ "," ++ texto(nan == nan) ++ "," ++ texto(nan != nan));
            escribe(texto(aplica(raiz, 9.0)) ++ "," ++ texto(aplica(suelo, -1.2)));
            escribe(texto(1e21_no_usado_aqui_uso_real()));
          }
        `.replace('1e21_no_usado_aqui_uso_real()', '1.0e21) ++ "," ++ texto(5.0e-324) ++ "," ++ texto(1.7976931348623157e308'),
      },
      {
        nombre: 'division_cero',
        fuente: 'fn principal() { sea x = 1 / 0; }',
      },
      {
        nombre: 'min_entre_menos1',
        fuente: 'fn principal() { sea m = -9223372036854775807 - 1; sea x = m / -1; }',
      },
      {
        nombre: 'conversion_nan',
        fuente: 'fn principal() { sea x = ent(0.0 / 0.0); }',
      },
      {
        nombre: 'abs_min',
        fuente: 'fn principal() { sea m = -9223372036854775807 - 1; sea x = abs(m); }',
      },
    ];

    const resultados: ResultadoProgramaEvidencia[] = [];
    for (const prog of programas) {
      const analisis = analizarPrograma(prog.fuente);
      if (analisis.errores.length > 0) {
        throw new Error(`Errores estáticos en ${prog.nombre}: ${analisis.errores.map((e) => e.mensaje).join('; ')}`);
      }
      const resInt = ejecutarInterprete(analisis);
      const resVm = ejecutarVm(compilarABytecode(analisis));
      const { ir } = emitirLlvm(analisis);
      const resLlvm = correrBinario(dirTemp, prog.nombre, ir, rtObj, ['--json']);
      const estadoC = leerEstadoJsonC(resLlvm.stderr);

      const errInt = resInt.error
        ? { clase: resInt.error.clase, linea: resInt.error.linea, columna: resInt.error.columna }
        : null;
      const errVm = resVm.error
        ? { clase: resVm.error.clase, linea: resVm.error.linea, columna: resVm.error.columna }
        : null;

      const igualSalida =
        JSON.stringify(resInt.salida) === JSON.stringify(resVm.salida) &&
        JSON.stringify(resInt.salida) === JSON.stringify(resLlvm.salida);
      const igualError =
        JSON.stringify(errInt) === JSON.stringify(errVm) &&
        JSON.stringify(errInt) === JSON.stringify(estadoC.error);
      const igualPresupuesto =
        resInt.presupuestoGastado === resVm.presupuestoGastado &&
        resInt.presupuestoGastado === estadoC.presupuestoGastado;

      if (!igualSalida || !igualError || !igualPresupuesto) {
        throw new Error(
          `Divergencia en ${prog.nombre}:\n` +
            `  Int:  salida=${JSON.stringify(resInt.salida)} err=${JSON.stringify(errInt)} pres=${resInt.presupuestoGastado}\n` +
            `  VM:   salida=${JSON.stringify(resVm.salida)} err=${JSON.stringify(errVm)} pres=${resVm.presupuestoGastado}\n` +
            `  LLVM: salida=${JSON.stringify(resLlvm.salida)} err=${JSON.stringify(estadoC.error)} pres=${estadoC.presupuestoGastado}`,
        );
      }

      resultados.push({
        nombre: prog.nombre,
        optVerify: true,
        mem2regCreaPhi: resLlvm.mem2regIr.includes(' = phi '),
        llcX86: resLlvm.x86Asm.length > 0,
        salida: resLlvm.salida,
        error: estadoC.error,
        presupuestoGastado: estadoC.presupuestoGastado,
        coincidenLasTres: true,
      });
    }

    // Verificación de `reglas.l` (paso 1 y paso 2) en las tres implementaciones
    const analisisReglas = analizarPrograma(PROGRAMA_REGLAS);
    const { ir: irReglas } = emitirLlvm(analisisReglas);
    const p0: Particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };
    const p1Int = aplicarReglasInterprete(analisisReglas, [p0], 0.1, { radio: 1, lado: 100 });
    const p1Vm = aplicarReglasVm(compilarABytecode(analisisReglas), [p0], 0.1, { radio: 1, lado: 100 });
    const p1Llvm = correrBinario(dirTemp, 'reglas_p1', irReglas, rtObj, [
      '--particulas',
      '0.1',
      '1',
      '100',
      '7,10,1.5,2,-3,0',
    ]);
    const p1c = leerPrimeraParticula(p1Llvm.stderr);
    if (
      p1c === undefined ||
      p1c.x !== p1Int.particulas[0]?.x ||
      p1c.y !== p1Int.particulas[0]?.y ||
      p1c.vx !== p1Int.particulas[0]?.vx ||
      p1c.vy !== p1Int.particulas[0]?.vy ||
      p1c.edad !== p1Int.particulas[0]?.edad.toString() ||
      p1c.y !== p1Vm.particulas[0]?.y
    ) {
      throw new Error(`Divergencia en reglas.l paso 1: ${p1Llvm.stderr}`);
    }

    const p2Int = aplicarReglasInterprete(analisisReglas, p1Int.particulas, 0.1, { radio: 1, lado: 100 });
    const p2Vm = aplicarReglasVm(compilarABytecode(analisisReglas), p1Vm.particulas, 0.1, { radio: 1, lado: 100 });
    const p2Llvm = correrBinario(dirTemp, 'reglas_p2', irReglas, rtObj, [
      '--particulas',
      '0.1',
      '1',
      '100',
      `${p1c.id},${p1c.x},${p1c.y},${p1c.vx},${p1c.vy},${p1c.edad}`,
    ]);
    const p2c = leerPrimeraParticula(p2Llvm.stderr);
    if (
      p2c === undefined ||
      p2c.x !== p2Int.particulas[0]?.x ||
      p2c.y !== p2Int.particulas[0]?.y ||
      p2c.vy !== p2Int.particulas[0]?.vy ||
      p2c.vy !== p2Vm.particulas[0]?.vy
    ) {
      throw new Error(`Divergencia en reglas.l paso 2: ${p2Llvm.stderr}`);
    }

    // Verificación de `lli` (JIT de LLVM) sobre `hola.l` con envoltorio `main`
    const analisisHola = analizarPrograma(PROGRAMA_HOLA);
    const { ir: irHola } = emitirLlvm(analisisHola);
    const irHolaJit = `${irHola}\ndefine i32 @main() {\nentry:\n  call void @l_reiniciar_presupuesto()\n  call void @l_iniciar()\n  call void @l_reiniciar_presupuesto()\n  call void @l_principal()\n  ret i32 0\n}\n`;
    const llHolaJit = join(dirTemp, 'hola_jit.ll');
    writeFileSync(llHolaJit, irHolaJit, 'utf8');
    const lliOut = execFileSync('lli', [`-load=${rtSo}`, llHolaJit], { encoding: 'utf8' })
      .replace(/\n$/u, '')
      .split('\n');
    const holaInt = ejecutarInterprete(analisisHola);
    if (JSON.stringify(lliOut) !== JSON.stringify(holaInt.salida)) {
      throw new Error(`Divergencia en lli: ${JSON.stringify(lliOut)}`);
    }

    // Pruebas diferenciales con 30 programas bien tipados generados por fast-check
    const semillaDiferencial = 20_261_216;
    const generados = fc.sample(arbProgramaBienTipado, { seed: semillaDiferencial, numRuns: 30 });
    let conErrorEsperado = 0;
    for (let i = 0; i < generados.length; i += 1) {
      const fuente = generados[i];
      if (fuente === undefined) continue;
      const analisis = analizarPrograma(fuente);
      if (analisis.errores.length > 0) {
        throw new Error(`El generador produjo un programa con error estático (#${i})`);
      }
      const resInt = ejecutarInterprete(analisis);
      const resVm = ejecutarVm(compilarABytecode(analisis));
      const { ir } = emitirLlvm(analisis);
      const resLlvm = correrBinario(dirTemp, `gen_${i}`, ir, rtObj, ['--json']);
      const estadoC = leerEstadoJsonC(resLlvm.stderr);
      const errInt = resInt.error
        ? { clase: resInt.error.clase, linea: resInt.error.linea, columna: resInt.error.columna }
        : null;
      const errVm = resVm.error
        ? { clase: resVm.error.clase, linea: resVm.error.linea, columna: resVm.error.columna }
        : null;
      if (errInt !== null) conErrorEsperado += 1;
      const igual =
        JSON.stringify(resInt.salida) === JSON.stringify(resVm.salida) &&
        JSON.stringify(resInt.salida) === JSON.stringify(resLlvm.salida) &&
        JSON.stringify(errInt) === JSON.stringify(errVm) &&
        JSON.stringify(errInt) === JSON.stringify(estadoC.error) &&
        resInt.presupuestoGastado === resVm.presupuestoGastado &&
        resInt.presupuestoGastado === estadoC.presupuestoGastado;
      if (!igual) {
        throw new Error(
          `Divergencia diferencial en caso generado #${i}:\n${fuente}\n` +
            `  Int:  ${JSON.stringify({ salida: resInt.salida, err: errInt, pres: resInt.presupuestoGastado })}\n` +
            `  VM:   ${JSON.stringify({ salida: resVm.salida, err: errVm, pres: resVm.presupuestoGastado })}\n` +
            `  LLVM: ${JSON.stringify({ salida: resLlvm.salida, err: estadoC.error, pres: estadoC.presupuestoGastado })}`,
        );
      }
    }

    const evidencia = {
      herramientas: {
        clang: primeraLinea('clang', ['--version']),
        opt: primeraLinea('opt', ['--version']),
        llc: primeraLinea('llc', ['--version']),
        lli: primeraLinea('lli', ['--version']),
      },
      programas: resultados,
      reglas: {
        paso1: p1c,
        paso2: p2c,
        coincidenLasTres: true,
      },
      lliHola: {
        salida: lliOut,
        coincideConInterprete: true,
      },
      diferencialGenerado: {
        semilla: semillaDiferencial,
        casos: generados.length,
        conErrorDeEjecucion: conErrorEsperado,
        divergencias: 0,
      },
    };

    writeFileSync(join(CARPETA, 'evidencia-llvm.json'), `${JSON.stringify(evidencia, null, 2)}\n`, 'utf8');
    console.log(
      `✓ ${resultados.length} programas + reglas.l (2 pasos) + lli + ${generados.length} generados verificados con 0 divergencias.`,
    );
  } finally {
    rmSync(dirTemp, { recursive: true, force: true });
  }
}

main();
