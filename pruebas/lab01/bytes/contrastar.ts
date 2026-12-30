/**
 * Contraste de la mesa `bytes` con la realidad. Una orden, desde la raíz del repositorio, en una máquina
 * x86-64 con Linux, GCC y Clang 21 (`libclang-rt-21-dev`):
 *
 *     nice -n 10 node pruebas/lab01/bytes/contrastar.ts
 *
 * - **Mover números.** `tira.c` guarda cada tipo en cada sitio y lee con cada tipo desde cada sitio. En
 *   little-endian lo hace el procesador, y en big-endian, GCC con `scalar_storage_order`.
 * - **La red.** `htons`, `htonl` y `htobe64`, y las tres instrucciones de dar la vuelta a los bytes.
 * - **Lo que C permite.** `permisos.c` lee a través de punteros todo lo que se puede haber escrito, copiado de
 *   una variable o con otro puntero.
 *   TypeSanitizer dice si el tipo no era ese, y UBSan, si la dirección no era múltiplo del tamaño. El primero
 *   no apunta lo que se copia de una variable de caracteres (`uint8_t`, `int8_t` o un texto): leer eso con
 *   otro tipo no se puede comprobar así, y se cuenta aparte.
 * - **Lo que se lee en la mesa.** Cientos de programas, con sus líneas de C tal como las enseña `escribirLinea`,
 *   compilados con GCC y con Clang. Las variables y la tira tienen que acabar con los mismos bytes.
 * - **El compilador.** `alias.c` tiene que dar 1 con punteros y 0 con `memcpy`, que es lo que cuenta la
 *   escena «Leer con otros ojos».
 *
 * Si todo coincide, escribe `bytes.json` con una huella de cada grupo, y la integración continua comprueba
 * el motor contra esas huellas sin compilador.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { huella, procesador, version } from '../comun/herramientas.ts';
import {
  copiadoComoCaracteres,
  entradaDeMovimiento,
  entradaDePermiso,
  enUnaLinea,
  finalEnElMotor,
  fuenteEnC,
  movimientoEnElMotor,
  movimientos,
  patronesDeRed,
  permisos,
  programasEscritos,
  redEnElMotor,
  reglaEnElMotor,
} from './casos.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_222n;
const PATRONES_DE_RED = 100_000;
const PROGRAMAS = 2000;
const CLANG = 'clang-21';

function compilar(carpeta: string, compilador: string, opciones: readonly string[], fuente: string): string {
  const programa = join(carpeta, `${fuente}${opciones.join('').replace(/[^a-z0-9]/giu, '')}-${compilador}`);
  execFileSync(compilador, ['-std=gnu23', ...opciones, '-o', programa, join(AQUI, `${fuente}.c`)]);
  return programa;
}

function preguntar(
  programa: string,
  argumentos: readonly string[],
  lineas: readonly string[],
): readonly string[] {
  const { stdout, stderr, status } = spawnSync(programa, argumentos, {
    input: `${lineas.join('\n')}\n`,
    maxBuffer: 1 << 28,
    encoding: 'utf8',
    // Sin buscar el nombre de cada función: son miles de avisos, y de cada uno solo se mira si está.
    env: { ...process.env, TYSAN_OPTIONS: 'symbolize=0' },
  });
  if (status !== 0) throw new Error(`${programa} terminó con ${String(status)}: ${stderr.slice(0, 500)}`);
  const salida = stdout.trimEnd().split('\n');
  if (salida.length !== lineas.length)
    throw new Error(`${salida.length} respuestas para ${lineas.length} casos`);
  return salida;
}

interface Comparacion {
  readonly casos: number;
  readonly diferencias: number;
  readonly huella: string;
}

function comparar(
  que: string,
  casos: readonly string[],
  reales: readonly string[],
  motor: readonly string[],
): Comparacion {
  const distintos = casos.flatMap((caso, i) => (reales[i] === motor[i] ? [] : [[caso, reales[i], motor[i]]]));
  for (const [caso, real, suyo] of distintos.slice(0, 10))
    process.stdout.write(
      `DIFERENCIA ${que}: ${String(caso)} → «${String(real)}», motor: «${String(suyo)}»\n`,
    );
  process.stdout.write(`${que}: ${casos.length} casos, ${distintos.length} diferencias\n`);
  return { casos: casos.length, diferencias: distintos.length, huella: huella(motor) };
}

function principal(): void {
  const carpeta = mkdtempSync(join(tmpdir(), 'estratos-lab01-bytes-'));
  try {
    const tira = compilar(carpeta, 'gcc', ['-O2', '-Wall', '-Wextra', '-Werror'], 'tira');
    const todos = [...movimientos(SEMILLA)];
    const entradas = todos.map(entradaDeMovimiento);
    const mover = comparar('mover', entradas, preguntar(tira, [], entradas), todos.map(movimientoEnElMotor));

    const patrones = [...patronesDeRed(SEMILLA, PATRONES_DE_RED)];
    const enHexadecimal = patrones.map((patron) => patron.toString(16));
    const red = comparar(
      'red',
      enHexadecimal,
      preguntar(tira, ['red'], enHexadecimal),
      patrones.map(redEnElMotor),
    );

    const leer = [...permisos()];
    const lecturas = leer.map(entradaDePermiso);
    const opciones = ['-O0', '-g', '-Wall', '-Wextra', '-Werror'];
    const enTrampa = ['-fsanitize=alignment', '-fsanitize-trap=alignment'];
    const deTipo = compilar(carpeta, CLANG, [...opciones, '-fsanitize=type'], 'permisos');
    const deSitio = compilar(carpeta, CLANG, [...opciones, ...enTrampa], 'permisos');
    const [tipos, lugares] = [preguntar(deTipo, [], lecturas), preguntar(deSitio, [], lecturas)];
    const reglas = leer.map(reglaEnElMotor);
    // El motor da una sola razón, y la primera que mira es la alineación.
    const protesta = lecturas.map((_, i) =>
      lugares[i] === '1' ? 'desalineado' : tipos[i] === '1' ? 'otro-tipo' : 'nada',
    );
    // De los trozos de un número del mismo tipo, la norma no dice nada claro, y TypeSanitizer no protesta.
    const delMotor = reglas.map((regla) => /^(?:desalineado|otro-tipo)/u.exec(regla)?.[0] ?? 'nada');
    const seVe = leer.map((permiso, i) => delMotor[i] !== 'otro-tipo' || !copiadoComoCaracteres(permiso));
    const losQueSeVen = (lista: readonly string[]): readonly string[] => lista.filter((_, i) => seVe[i]);
    const sinDetector = seVe.filter((ve) => !ve).length;
    process.stdout.write(`permisos: ${sinDetector} casos que TypeSanitizer no puede ver\n`);
    const permitir = {
      ...comparar('permisos', losQueSeVen(lecturas), losQueSeVen(protesta), losQueSeVen(delMotor)),
      sinDetector,
      huella: huella(reglas),
    };

    const escritos = programasEscritos(SEMILLA, PROGRAMAS);
    writeFileSync(join(carpeta, 'escritos.c'), fuenteEnC(escritos));
    const lineasDe = escritos.map(enUnaLinea);
    const finales = escritos.map(finalEnElMotor);
    const compilados = ['gcc', CLANG].map((compilador) => {
      const programa = join(carpeta, `escritos-${compilador}`);
      const fuente = join(carpeta, 'escritos.c');
      const avisos = ['-std=c23', '-D_DEFAULT_SOURCE', '-Wall', '-Wextra', '-Werror', '-pedantic-errors'];
      execFileSync(compilador, ['-O2', ...avisos, fuente, '-o', programa]);
      const salida = execFileSync(programa, { encoding: 'utf8', maxBuffer: 2 ** 26 })
        .trimEnd()
        .split('\n');
      return comparar(`escritos con ${compilador}`, lineasDe, salida, finales);
    });
    const escrito = {
      programas: escritos.length,
      diferencias: compilados.reduce((suma, { diferencias }) => suma + diferencias, 0),
      huella: huella([...lineasDe, ...finales]),
    };

    const alias = ['gcc', CLANG].map((compilador) => {
      const programa = compilar(carpeta, compilador, ['-O2', '-w'], 'alias');
      return { compilador: version(compilador), sale: execFileSync(programa, { encoding: 'utf8' }).trim() };
    });
    for (const { compilador, sale } of alias) process.stdout.write(`alias con ${compilador}: ${sale}\n`);

    const mal = mover.diferencias + red.diferencias + permitir.diferencias + escrito.diferencias;
    if (mal > 0 || alias.some(({ sale }) => sale !== '1 0')) {
      process.exitCode = 1;
      return;
    }
    const informe = {
      que: 'Guardar y leer números en una tira de bytes, en el procesador, con GCC y con los detectores de Clang, frente al motor de lab01/bytes',
      orden: 'nice -n 10 node pruebas/lab01/bytes/contrastar.ts',
      gcc: version('gcc'),
      clang: version(CLANG),
      procesador: procesador(),
      semilla: SEMILLA.toString(),
      patronesDeRed: PATRONES_DE_RED,
      mover,
      red,
      permisos: permitir,
      escritos: { semilla: SEMILLA.toString(), alAzar: PROGRAMAS, ...escrito },
      alias,
    };
    writeFileSync(join(AQUI, 'bytes.json'), `${JSON.stringify(informe, null, 2)}\n`);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

if (import.meta.main) principal();
