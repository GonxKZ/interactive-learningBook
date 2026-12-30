/**
 * Contraste de la mesa `coma-flotante` con la realidad. Una orden, desde la raíz del repositorio, en una
 * máquina x86-64 con Linux, GCC y LLVM 21 (`llvm-21-dev`):
 *
 *     nice -n 10 node pruebas/lab01/coma-flotante/contrastar.ts [--muestras 2000] [--ampliado 10000000]
 *
 * Hace cuatro comparaciones:
 *
 * - **El procesador.** `procesador.c` ejecuta cada operación con ensamblador en línea, en binary16,
 *   binary32 y binary64, con los cuatro modos de redondeo y, en los dos últimos, también con los
 *   subnormales apagados (FTZ y DAZ). Se compara el patrón entero, `NaN` incluidos, y los avisos de MXCSR.
 * - **Comparar.** Las mismas parejas con `ucomiss` y `ucomisd`, y con `APFloat`: quién es menor, si son
 *   iguales o si no tienen orden, que es lo que pasa con un `NaN`.
 * - **`APFloat`.** Los formatos que el procesador no tiene: las 65 536 parejas del de ocho bits, bfloat16
 *   y, otra vez, binary16.
 * - **Los decimales.** Leer un texto en los cuatro modos, contra `strtof`, `strtod` y `APFloat`, y escribir
 *   un número con todas sus cifras, contra `printf`.
 *
 * Si todo coincide, escribe `coma-flotante.json` con una huella de cada grupo, y la integración continua
 * comprueba el motor contra esas huellas sin compilador. Con `--ampliado N` repite las operaciones con N
 * parejas al azar por formato, distintas en cada grupo, y en tandas para que la memoria no dependa de N.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { OPERACIONES } from '#dominio/laboratorios/lab01/comun/camino.ts';
import {
  decodificar,
  FORMATOS,
  MODOS,
  patronDeTexto,
  valorDe,
  type NombreDeFormato,
} from '#dominio/laboratorios/lab01/comun/flotante.ts';
import { decimalCompleto } from '#dominio/laboratorios/lab01/comun/racional.ts';
import { procesador, version } from '../comun/herramientas.ts';
import {
  grupos,
  gruposDeOrden,
  nombreDelGrupo,
  ORDENES,
  ordenDelMotor,
  parejasAlAzar,
  parejasFijas,
  registro,
  registroDelMotor,
  textosAlAzar,
  type Grupo,
  type GrupoDeOrden,
  type Pareja,
} from './casos.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_216n;
const SEMILLA_AMPLIADA = 12_162_026n;
const PAREJAS_POR_TANDA = 50_000;
const ORDEN = 'nice -n 10 node pruebas/lab01/coma-flotante/contrastar.ts';

const DEL_PROCESADOR: readonly NombreDeFormato[] = ['binary16', 'binary32', 'binary64'];
const DE_APFLOAT: readonly NombreDeFormato[] = ['ocho-bits', 'bfloat16', 'binary16'];

interface Programas {
  readonly procesador: string;
  readonly pequenos: string;
  readonly decimales: string;
}

function compilar(carpeta: string): Programas {
  const [conProcesador, pequenos, decimales] = ['procesador', 'pequenos', 'decimales'].map((nombre) =>
    join(carpeta, nombre),
  );
  if (conProcesador === undefined || pequenos === undefined || decimales === undefined)
    throw new Error('Faltan rutas');
  const deC = ['-std=gnu23', '-O2', '-Wall', '-Wextra', '-Werror'];
  execFileSync('gcc', [...deC, '-mf16c', '-o', conProcesador, join(AQUI, 'procesador.c')]);
  execFileSync('gcc', [...deC, '-frounding-math', '-o', decimales, join(AQUI, 'decimales.c'), '-lm']);
  const llvm = (opcion: string): string[] =>
    execFileSync('/usr/lib/llvm-21/bin/llvm-config', [opcion], { encoding: 'utf8' }).trim().split(/\s+/u);
  execFileSync('clang++', [
    ...llvm('--cxxflags'),
    '-O2',
    '-o',
    pequenos,
    join(AQUI, 'pequenos.cpp'),
    ...llvm('--ldflags'),
    ...llvm('--libs'),
  ]);
  return { procesador: conProcesador, pequenos, decimales };
}

function ejecutar(programa: string, argumentos: readonly string[], entrada: Buffer | string): Buffer {
  const { stdout, status, stderr } = spawnSync(programa, argumentos, { input: entrada, maxBuffer: 1 << 28 });
  if (status !== 0) throw new Error(`${programa} terminó con ${String(status)}: ${stderr.toString()}`);
  return stdout;
}

/** Lo que da el mundo de verdad para una tanda de parejas: el resultado de cada una y sus avisos. */
function preguntar(
  programas: Programas,
  { quien, formato, subnormales }: GrupoDeOrden,
  modo: number,
  operacion: number,
  parejas: readonly Pareja[],
): readonly (readonly [bigint, number])[] {
  const entrada = Buffer.allocUnsafe(parejas.length * 16);
  parejas.forEach(([a, b], indice) => {
    entrada.writeBigUInt64LE(a, indice * 16);
    entrada.writeBigUInt64LE(b, indice * 16 + 8);
  });
  const argumentos = [
    (quien === 'procesador' ? DEL_PROCESADOR : DE_APFLOAT).indexOf(formato),
    modo,
    operacion,
    ...(quien === 'procesador' ? [subnormales ? 1 : 0] : []),
  ].map(String);
  const salida = ejecutar(
    quien === 'procesador' ? programas.procesador : programas.pequenos,
    argumentos,
    entrada,
  );
  if (salida.length !== entrada.length) throw new Error(`Esperaba ${parejas.length} resultados`);
  return parejas.map((_, indice) => [
    salida.readBigUInt64LE(indice * 16),
    Number(salida.readBigUInt64LE(indice * 16 + 8)),
  ]);
}

/** Cada operación, ya en la forma en que se compara. */
function deFuera(programas: Programas, grupo: Grupo, parejas: readonly Pareja[]): readonly string[] {
  const [modo, operacion] = [MODOS.indexOf(grupo.modo), OPERACIONES.indexOf(grupo.operacion)];
  return preguntar(programas, grupo, modo, operacion, parejas).map(([patron, avisos]) =>
    registro(grupo, patron, avisos),
  );
}

/** El orden de cada pareja. La operación 4 es comparar. */
const ordenDeFuera = (
  programas: Programas,
  grupo: GrupoDeOrden,
  parejas: readonly Pareja[],
): readonly string[] =>
  preguntar(programas, grupo, 0, 4, parejas).map(([orden]) => ORDENES[Number(orden)] ?? 'nada');

interface Comparacion {
  readonly casos: number;
  readonly diferencias: number;
  readonly huella: string;
}

function comparar(
  nombre: string,
  parejas: Iterable<Pareja>,
  mundo: (tanda: readonly Pareja[]) => readonly string[],
  delMotor: (pareja: Pareja) => string,
): Comparacion {
  const resumen = createHash('sha256');
  let [casos, diferencias] = [0, 0];
  let tanda: Pareja[] = [];
  const vaciar = (): void => {
    const reales = mundo(tanda);
    tanda.forEach((pareja, indice) => {
      const real = reales[indice] ?? '';
      resumen.update(`${real}\n`);
      const motor = delMotor(pareja);
      if (motor === real) return;
      diferencias += 1;
      if (diferencias <= 5) {
        const [a, b] = pareja.map((patron) => `0x${patron.toString(16)}`);
        process.stdout.write(`DIFERENCIA ${nombre}: ${a} y ${b} → «${real}», motor: «${motor}»\n`);
      }
    });
    casos += tanda.length;
    tanda = [];
  };
  for (const pareja of parejas) {
    tanda.push(pareja);
    if (tanda.length === PAREJAS_POR_TANDA) vaciar();
  }
  if (tanda.length > 0) vaciar();
  return { casos, diferencias, huella: resumen.digest('hex') };
}

function contrastarDecimales(programas: Programas, cuantos: number): { casos: number; diferencias: number } {
  let [casos, diferencias] = [0, 0];
  const comprobar = (que: string, entrada: string, real: string, motor: string): void => {
    casos += 1;
    if (real === motor) return;
    diferencias += 1;
    if (diferencias <= 10)
      process.stdout.write(`DIFERENCIA ${que} «${entrada}» → «${real}», motor: «${motor}»\n`);
  };
  const lineas = (salida: Buffer): readonly string[] => salida.toString().trimEnd().split('\n');

  const lectores = [
    ...['binary32', 'binary64'].map((n) => [n, 'c'] as const),
    ...DE_APFLOAT.map((n) => [n, 'apfloat'] as const),
  ];
  for (const { nombre, ...f } of Object.values(FORMATOS)) {
    const textos = textosAlAzar({ nombre, ...f }, SEMILLA, cuantos);
    for (const [cual, lector] of lectores) {
      if (cual !== nombre) continue;
      MODOS.forEach((modo, numero) => {
        const reales = lineas(
          lector === 'c'
            ? ejecutar(
                programas.decimales,
                ['leer', String(DEL_PROCESADOR.indexOf(nombre)), String(numero)],
                `${textos.join('\n')}\n`,
              )
            : ejecutar(
                programas.pequenos,
                ['texto', String(DE_APFLOAT.indexOf(nombre)), String(numero)],
                `${textos.join('\n')}\n`,
              ),
        );
        textos.forEach((texto, indice) => {
          const motor = patronDeTexto({ nombre, ...f }, texto, modo);
          comprobar(`leer ${nombre} ${modo}`, texto, reales[indice] ?? '', motor?.toString(16) ?? 'nada');
        });
      });
    }
  }

  for (const nombre of DEL_PROCESADOR) {
    const f = FORMATOS[nombre];
    const patrones = [...parejasAlAzar(f, SEMILLA, cuantos)]
      .flat()
      .filter((patron) => !['infinito', 'nan'].includes(decodificar(f, patron).clase))
      .slice(0, cuantos);
    const reales = lineas(
      ejecutar(
        programas.decimales,
        ['escribir', String(DEL_PROCESADOR.indexOf(nombre))],
        `${patrones.map((patron) => patron.toString(16)).join('\n')}\n`,
      ),
    );
    patrones.forEach((patron, indice) => {
      const valor = valorDe(f, patron);
      const motor = valor === null ? 'nada' : (decimalCompleto(valor) ?? 'no se acaba');
      const real = (reales[indice] ?? '').replace(/\.?0+$/u, '');
      // El signo del cero no está en la fracción: lo lleva el patrón.
      const deC = motor.replaceAll('\u202F', '').replace(',', '.').replace('−', '-');
      comprobar(
        `escribir ${nombre}`,
        patron.toString(16),
        real.replace(/^-0?$/u, '0').replace(/^$/u, '0'),
        deC,
      );
    });
  }
  return { casos, diferencias };
}

function principal(): void {
  const { values } = parseArgs({
    options: { muestras: { type: 'string', default: '2000' }, ampliado: { type: 'string', default: '0' } },
  });
  const [muestras, ampliado] = [Number(values.muestras), Number(values.ampliado)];
  const carpeta = mkdtempSync(join(tmpdir(), 'estratos-lab01-'));
  try {
    const programas = compilar(carpeta);
    const operaciones = (grupo: Grupo, parejas: Iterable<Pareja>): Comparacion =>
      comparar(
        nombreDelGrupo(grupo),
        parejas,
        (tanda) => deFuera(programas, grupo, tanda),
        (pareja) => registroDelMotor(grupo, pareja),
      );
    const orden = (grupo: GrupoDeOrden, parejas: Iterable<Pareja>): Comparacion =>
      comparar(
        `${grupo.quien} ${grupo.formato} comparar${grupo.subnormales ? '' : ' sin subnormales'}`,
        parejas,
        (tanda) => ordenDeFuera(programas, grupo, tanda),
        (pareja) => ordenDelMotor(grupo, pareja),
      );
    const total = { casos: 0, diferencias: 0 };
    const fijos = grupos().map((grupo) => {
      const { casos, diferencias, huella } = operaciones(grupo, parejasFijas(grupo, SEMILLA, muestras));
      total.casos += casos;
      total.diferencias += diferencias;
      return { ...grupo, casos, huella };
    });
    process.stdout.write(`Operaciones: ${total.casos} casos, ${total.diferencias} diferencias\n`);
    const comparadas = gruposDeOrden.map((grupo) => ({
      ...grupo,
      ...orden(grupo, parejasFijas(grupo, SEMILLA, muestras)),
    }));
    const sumar = (que: 'casos' | 'diferencias'): number =>
      comparadas.reduce((suma, grupo) => suma + grupo[que], 0);
    const comparaciones = { casos: sumar('casos'), diferencias: sumar('diferencias') };
    process.stdout.write(
      `Comparaciones: ${comparaciones.casos} casos, ${comparaciones.diferencias} diferencias\n`,
    );
    const decimales = contrastarDecimales(programas, muestras);
    process.stdout.write(`Decimales: ${decimales.casos} casos, ${decimales.diferencias} diferencias\n`);

    const mas = { casos: 0, diferencias: 0 };
    if (ampliado > 0) {
      for (const [numero, grupo] of grupos().entries()) {
        if (grupo.formato === 'ocho-bits') continue;
        const suyos = grupos().filter(({ formato }) => formato === grupo.formato).length;
        const parejas = parejasAlAzar(
          FORMATOS[grupo.formato],
          SEMILLA_AMPLIADA + BigInt(numero),
          Math.ceil(ampliado / suyos),
        );
        const { casos, diferencias } = operaciones(grupo, parejas);
        mas.casos += casos;
        mas.diferencias += diferencias;
        process.stdout.write(`${nombreDelGrupo(grupo)}: ${casos} más, ${diferencias} diferencias\n`);
      }
      process.stdout.write(`Ampliado: ${mas.casos} casos, ${mas.diferencias} diferencias\n`);
    }

    if (total.diferencias + comparaciones.diferencias + decimales.diferencias + mas.diferencias > 0) {
      process.exitCode = 1;
      return;
    }
    const informe = {
      que: 'Operaciones y decimales de coma flotante en el procesador, en APFloat y en glibc frente al motor de lab01/coma-flotante',
      orden: `${ORDEN} --muestras ${muestras}${ampliado > 0 ? ` --ampliado ${ampliado}` : ''}`,
      gcc: version('gcc'),
      clang: version('clang'),
      procesador: procesador(),
      semilla: SEMILLA.toString(),
      muestras,
      ...total,
      comparaciones: { ...comparaciones, grupos: comparadas },
      decimales,
      ...(ampliado > 0
        ? { ampliado: { semilla: SEMILLA_AMPLIADA.toString(), parejasPorFormato: ampliado, ...mas } }
        : {}),
      grupos: fijos,
    };
    writeFileSync(join(AQUI, 'coma-flotante.json'), `${JSON.stringify(informe, null, 2)}\n`);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

if (import.meta.main) principal();
