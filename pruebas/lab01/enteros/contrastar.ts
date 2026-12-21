/**
 * Contraste de la mesa `enteros` con la realidad. Una orden, desde la raíz del repositorio, en una
 * máquina x86-64 con Linux, GCC y Clang:
 *
 *     nice -n 10 node pruebas/lab01/enteros/contrastar.ts [--muestras 10000] [--ampliado 1000000]
 *
 * Hace dos comparaciones:
 *
 * - **La máquina.** Compila `maquina.c`, que ejecuta cada instrucción con ensamblador en línea, y
 *   compara caso a caso el resultado, la mitad alta, la excepción y las banderas que el manual de Intel
 *   define (tabla A-2 del volumen 1). Las que deja indefinidas tienen que salir indefinidas también en
 *   el motor.
 * - **El lenguaje.** Compila `lenguaje.c` con GCC y con Clang, los dos con UBSan en modo trampa, y
 *   compara el tipo y el valor de cada expresión, lo que queda al guardarla y qué casos son
 *   comportamiento indefinido.
 *
 * Si todo coincide, escribe `maquina.json` y `lenguaje.json` con una huella de cada grupo de casos, y la
 * integración continua comprueba el motor contra esas huellas sin compilador. Con `--ampliado N`
 * repite las dos comparaciones con N casos al azar por grupo y otras semillas; esos no se guardan, solo
 * cuántos fueron y cuántos fallaron. Van en tandas de `CASOS_POR_TANDA`, para que la memoria que gasta
 * no dependa de N.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  cuentaEfectiva,
  ejecutar,
  type Banderas,
  type Ejecucion,
  type NombreDeBandera,
} from '#dominio/laboratorios/lab01/enteros/maquina.ts';
import {
  banderasDe,
  gruposDeLenguaje,
  gruposDeMaquina,
  indiceDeTipo,
  registro,
  registroDeLenguaje,
  type CasoDeLenguaje,
  type CasoDeMaquina,
  type GrupoDeLenguaje,
  type GrupoDeMaquina,
  type QueCasos,
} from './casos.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_216n;
const SEMILLA_AMPLIADA = 12_162_026n;
const CASOS_POR_TANDA = 20_000;
const ORDEN = 'nice -n 10 node pruebas/lab01/enteros/contrastar.ts';

/* ------------------------------------------------------------------------------------------------ */
/* La máquina                                                                                       */
/* ------------------------------------------------------------------------------------------------ */

/** Lo que la tabla A-2 del volumen 1 marca como indefinido («—») tras cada instrucción. */
function indefinidasSegunIntel({ instruccion, anchura, b }: CasoDeMaquina): readonly NombreDeBandera[] {
  switch (instruccion) {
    case 'mul':
    case 'imul':
      return ['sf', 'zf'];
    case 'div':
    case 'idiv':
      return ['cf', 'of', 'sf', 'zf'];
    case 'shl':
    case 'shr':
    case 'sar':
    case 'rol':
    case 'ror':
      return cuentaEfectiva(anchura, b) > 1 ? ['of'] : [];
    case 'add':
    case 'sub':
    case 'cmp':
    case 'neg':
    case 'not':
    case 'and':
    case 'or':
    case 'xor':
    case 'movsx':
    case 'movzx':
      return [];
  }
}

/** Una línea de `maquina.c` convertida a la forma del motor. */
function deLaCpu(caso: CasoDeMaquina, linea: string): Ejecucion {
  const [resultado, alto, rflags, excepcion] = linea.split(' ');
  if (resultado === undefined || alto === undefined || rflags === undefined || excepcion === undefined) {
    throw new Error(`Salida mal formada: «${linea}»`);
  }
  const bits = Number.parseInt(rflags, 16);
  const bit = (posicion: number): 0 | 1 => (((bits >> posicion) & 1) === 1 ? 1 : 0);
  const leidas: Banderas = { cf: bit(0), of: bit(11), sf: bit(7), zf: bit(6) };
  const fallo = excepcion === '1';
  const indefinidas = fallo ? [] : indefinidasSegunIntel(caso);
  const banderas: Banderas = {
    cf: indefinidas.includes('cf') ? 'indefinida' : leidas.cf,
    of: indefinidas.includes('of') ? 'indefinida' : leidas.of,
    sf: indefinidas.includes('sf') ? 'indefinida' : leidas.sf,
    zf: indefinidas.includes('zf') ? 'indefinida' : leidas.zf,
  };
  const valor = (texto: string): bigint | null => (texto === '-' ? null : BigInt(`0x${texto}`));
  return { resultado: valor(resultado), alto: valor(alto), banderas, excepcion: fallo };
}

const hex = (valor: bigint): string => valor.toString(16);

export function registroDelMotor({ instruccion, anchura, hasta, a, b, antes }: CasoDeMaquina): string {
  return registro(ejecutar(instruccion, anchura, a, b, banderasDe(antes), hasta));
}

const entradaDeMaquina = ({ instruccion, anchura, hasta, a, b, antes }: CasoDeMaquina): string =>
  `${instruccion} ${anchura} ${hasta} ${hex(a)} ${hex(b)} ${antes.toString(16)}`;

/* ------------------------------------------------------------------------------------------------ */
/* El lenguaje                                                                                      */
/* ------------------------------------------------------------------------------------------------ */

const entradaDeLenguaje = ({ operador, tipoA, tipoB, a, b }: CasoDeLenguaje): string =>
  `${operador} ${indiceDeTipo(tipoA)} ${indiceDeTipo(tipoB)} ${hex(a)} ${hex(b)}`;

/* ------------------------------------------------------------------------------------------------ */
/* Lo común                                                                                         */
/* ------------------------------------------------------------------------------------------------ */

/** Huella de una lista de registros: lo que se guarda y lo que vuelve a calcular la integración continua. */
export function huella(registros: Iterable<string>): string {
  const resumen = createHash('sha256');
  for (const linea of registros) resumen.update(`${linea}\n`);
  return resumen.digest('hex');
}

function ejecutarPrograma(ejecutable: string, lineas: readonly string[]): readonly string[] {
  const { stdout, status, stderr } = spawnSync(ejecutable, {
    input: `${lineas.join('\n')}\n`,
    maxBuffer: 1 << 30,
    encoding: 'utf8',
  });
  if (status !== 0) throw new Error(`${ejecutable} terminó con ${String(status)}: ${stderr}`);
  const salida = stdout.trimEnd().split('\n');
  if (salida.length !== lineas.length)
    throw new Error(`Esperaba ${lineas.length} líneas y llegaron ${salida.length}`);
  return salida;
}

interface Comparacion {
  readonly huella: string;
  readonly diferencias: readonly string[];
}

/**
 * Compara cada caso en todos los programas con lo que dice el motor. `leer` pone la salida de un
 * programa en la forma del motor.
 */
function comparar<Caso>(
  casos: readonly Caso[],
  programas: readonly string[],
  entrada: (caso: Caso) => string,
  leer: (caso: Caso, linea: string) => string,
  motor: (caso: Caso) => string,
): Comparacion {
  const lineas = casos.map(entrada);
  const salidas = programas.map((programa) => ejecutarPrograma(programa, lineas));
  const reales: string[] = [];
  const diferencias: string[] = [];
  casos.forEach((caso, indice) => {
    const esperado = motor(caso);
    salidas.forEach((salida, cual) => {
      const real = leer(caso, salida[indice] ?? '');
      if (cual === 0) reales.push(real);
      if (real !== esperado && diferencias.length < 20) {
        diferencias.push(
          `${lineas[indice] ?? ''} → ${programas[cual] ?? ''}: «${real}», motor: «${esperado}»`,
        );
      }
    });
  });
  return { huella: huella(reales), diferencias };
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

interface Familia<Grupo extends { readonly casos: readonly Caso[] }, Caso> {
  readonly nombre: string;
  readonly grupos: (semilla: bigint, muestras: number, cuales: QueCasos) => Generator<Grupo>;
  readonly programas: readonly string[];
  readonly entrada: (caso: Caso) => string;
  readonly leer: (caso: Caso, linea: string) => string;
  readonly motor: (caso: Caso) => string;
  readonly describir: (grupo: Grupo) => Record<string, string | number>;
}

interface Recuento {
  readonly grupos: readonly Record<string, string | number>[];
  readonly casos: number;
  readonly diferencias: number;
  readonly casosAmpliados: number;
  readonly diferenciasAmpliadas: number;
}

function contrastar<Grupo extends { readonly casos: readonly Caso[] }, Caso>(
  familia: Familia<Grupo, Caso>,
  muestras: number,
  ampliado: number,
): Recuento {
  const grupos: Record<string, string | number>[] = [];
  let casos = 0;
  let diferencias = 0;
  for (const grupo of familia.grupos(SEMILLA, muestras, 'completos')) {
    const comparacion = comparar(
      grupo.casos,
      familia.programas,
      familia.entrada,
      familia.leer,
      familia.motor,
    );
    const datos = familia.describir(grupo);
    for (const diferencia of comparacion.diferencias) process.stdout.write(`DIFERENCIA ${diferencia}\n`);
    process.stdout.write(
      `${familia.nombre} ${Object.values(datos).join(' ')}: ${grupo.casos.length} casos, ${comparacion.diferencias.length} diferencias\n`,
    );
    grupos.push({ ...datos, casos: grupo.casos.length, huella: comparacion.huella });
    casos += grupo.casos.length;
    diferencias += comparacion.diferencias.length;
  }
  let casosAmpliados = 0;
  let diferenciasAmpliadas = 0;
  for (let hechos = 0, tanda = 0n; hechos < ampliado; hechos += CASOS_POR_TANDA, tanda += 1n) {
    const deEstaTanda = Math.min(CASOS_POR_TANDA, ampliado - hechos);
    for (const grupo of familia.grupos(SEMILLA_AMPLIADA + tanda, deEstaTanda, 'al-azar')) {
      const comparacion = comparar(
        grupo.casos,
        familia.programas,
        familia.entrada,
        familia.leer,
        familia.motor,
      );
      for (const diferencia of comparacion.diferencias)
        process.stdout.write(`DIFERENCIA AMPLIADA ${diferencia}\n`);
      casosAmpliados += grupo.casos.length;
      diferenciasAmpliadas += comparacion.diferencias.length;
    }
  }
  process.stdout.write(
    `${familia.nombre}: ${casos} casos y ${diferencias} diferencias; ampliado, ${casosAmpliados} casos y ${diferenciasAmpliadas} diferencias\n`,
  );
  return { grupos, casos, diferencias, casosAmpliados, diferenciasAmpliadas };
}

function guardar(
  archivo: string,
  que: string,
  herramientas: Record<string, string>,
  muestras: number,
  ampliado: number,
  recuento: Recuento,
): void {
  const informe = {
    que,
    orden: `${ORDEN} --muestras ${muestras}${ampliado > 0 ? ` --ampliado ${ampliado}` : ''}`,
    ...herramientas,
    semilla: SEMILLA.toString(),
    muestras,
    casos: recuento.casos,
    diferencias: recuento.diferencias,
    ...(ampliado > 0
      ? {
          ampliado: {
            primeraSemilla: SEMILLA_AMPLIADA.toString(),
            casosPorTanda: CASOS_POR_TANDA,
            muestras: ampliado,
            casos: recuento.casosAmpliados,
            diferencias: recuento.diferenciasAmpliadas,
          },
        }
      : {}),
    grupos: recuento.grupos,
  };
  writeFileSync(join(AQUI, archivo), `${JSON.stringify(informe, null, 2)}\n`);
}

function principal(): void {
  const { values } = parseArgs({
    options: { muestras: { type: 'string', default: '10000' }, ampliado: { type: 'string', default: '0' } },
  });
  const muestras = Number(values.muestras);
  const ampliado = Number(values.ampliado);
  const carpeta = mkdtempSync(join(tmpdir(), 'estratos-lab01-'));
  try {
    const maquina = join(carpeta, 'maquina');
    execFileSync('gcc', [
      '-std=c23',
      '-O2',
      '-mno-red-zone',
      '-Wall',
      '-Wextra',
      '-Werror',
      '-o',
      maquina,
      join(AQUI, 'maquina.c'),
    ]);
    const conUbsan = [
      '-std=c23',
      '-O0',
      '-Wall',
      '-Wextra',
      '-Wno-sign-compare',
      '-Werror',
      '-fsanitize=undefined',
      '-fsanitize-trap=undefined',
    ];
    const conGcc = join(carpeta, 'lenguaje-gcc');
    const conClang = join(carpeta, 'lenguaje-clang');
    execFileSync('gcc', [...conUbsan, '-o', conGcc, join(AQUI, 'lenguaje.c')]);
    execFileSync('clang', [...conUbsan, '-o', conClang, join(AQUI, 'lenguaje.c')]);

    const deMaquina = contrastar<GrupoDeMaquina, CasoDeMaquina>(
      {
        nombre: 'máquina',
        grupos: gruposDeMaquina,
        programas: [maquina],
        entrada: entradaDeMaquina,
        leer: (caso, linea) => registro(deLaCpu(caso, linea)),
        motor: registroDelMotor,
        describir: ({ instruccion, anchura, hasta }) => ({ instruccion, anchura, hasta }),
      },
      muestras,
      ampliado,
    );
    const deLenguaje = contrastar<GrupoDeLenguaje, CasoDeLenguaje>(
      {
        nombre: 'lenguaje',
        grupos: gruposDeLenguaje,
        programas: [conGcc, conClang],
        entrada: entradaDeLenguaje,
        leer: (_, linea) => linea,
        motor: registroDeLenguaje,
        describir: ({ operador, tipoA, tipoB }) => ({ operador, tipoA: tipoA.nombre, tipoB: tipoB.nombre }),
      },
      muestras,
      ampliado,
    );
    if (
      deMaquina.diferencias +
        deMaquina.diferenciasAmpliadas +
        deLenguaje.diferencias +
        deLenguaje.diferenciasAmpliadas >
      0
    ) {
      process.exitCode = 1;
      return;
    }
    guardar(
      'maquina.json',
      'Instrucciones de enteros de x86-64 ejecutadas en la CPU frente al motor de lab01/enteros',
      { compilador: version('gcc'), procesador: procesador() },
      muestras,
      ampliado,
      deMaquina,
    );
    guardar(
      'lenguaje.json',
      'Expresiones de C23 compiladas con UBSan en modo trampa frente al modelo de C de lab01/enteros',
      { gcc: version('gcc'), clang: version('clang') },
      muestras,
      ampliado,
      deLenguaje,
    );
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

if (import.meta.main) principal();
