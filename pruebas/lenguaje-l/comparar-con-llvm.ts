/**
 * Compila con LLVM programas de L escritos al azar, los ejecuta y comprueba que hacen lo mismo que el
 * intérprete: lo que escriben, dónde fallan y cuánto presupuesto gastan.
 *
 *   node pruebas/lenguaje-l/comparar-con-llvm.ts [cuántos] [semilla]
 *
 * Necesita `clang`, así que no lo hace la integración continua. Deja lo que ha comprobado en
 * `comparacion-con-llvm.json`, con una huella de lo que sale del emisor y del anfitrión en C.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspect } from 'node:util';
import { comprobar } from '../../src/domain/lenguaje-l/_pruebas/implementaciones.ts';
import { programaDe } from '../../src/domain/lenguaje-l/_pruebas/programas-al-azar.ts';
import {
  PROGRAMAS,
  ejecutar,
  emitirIr,
  escribirModuloDeIr,
  interpretar,
  moverParticulas,
  PRELUDIO_DE_IR,
  type Particula,
} from '../../src/domain/lenguaje-l/index.ts';
import {
  ANFITRION,
  EVIDENCIA,
  azar,
  cintaDe,
  huellaDelEmisor,
  numerosDificiles,
  particulaDe,
} from './evidencia-de-llvm.ts';

const [cuantos = 300, semilla = 1] = process.argv.slice(2).map(Number);
const carpeta = mkdtempSync(join(tmpdir(), 'l-con-llvm-'));

function orden(
  programa: string,
  ...argumentos: readonly string[]
): { salida: string; error: string; codigo: number | null } {
  const { stdout, stderr, status, error } = spawnSync(programa, argumentos, {
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });
  if (error !== undefined) throw error;
  return { salida: stdout, error: stderr, codigo: status };
}
function compilar(...argumentos: readonly string[]): void {
  const { codigo, error } = orden('clang', '-Wall', '-Wextra', '-Wno-override-module', ...argumentos);
  if (codigo !== 0 || error !== '') throw new Error(`clang ${argumentos.join(' ')}\n${error}`);
}

const conSalto = (lineas: readonly string[]): string => lineas.map((linea) => `${linea}\n`).join('');

/** Lo que tiene que escribir el programa compilado, según el intérprete. */
function esperado(fuente: string): { readonly salida: string; readonly error: string } {
  const { salida, fallo, gastado } = ejecutar(interpretar, comprobar(fuente));
  const aviso =
    fallo === null ? '' : `${fallo.clase} en la línea ${fallo.sitio.linea}, columna ${fallo.sitio.columna}\n`;
  return { salida: conSalto(salida), error: `${aviso}gastado: ${gastado}\n` };
}

function esperadoConReglas(
  fuente: string,
  particula: Particula,
): { readonly salida: string; readonly error: string } {
  const cargado = interpretar(comprobar(fuente));
  const { salida, fallos, particulas } = moverParticulas(cargado, [particula], 0.1);
  const [{ id, x, y, vx, vy, edad } = particula] = particulas;
  const [fallo] = fallos;
  const enTexto = (numero: number): string =>
    Number.isNaN(numero) ? 'nan' : String(numero).replace('Infinity', 'inf');
  return {
    salida: conSalto([
      ...cargado.inicio.salida,
      ...salida,
      [id, ...[x, y, vx, vy].map(enTexto), edad].join(' '),
    ]),
    error:
      fallo === undefined
        ? ''
        : `${fallo.fallo.clase} en la línea ${fallo.fallo.sitio.linea}, columna ${fallo.fallo.sitio.columna}\n`,
  };
}

const distintos: string[] = [];
function comparar(fuente: string, optimizacion: string, particula: Particula): void {
  const ir = join(carpeta, 'programa.ll');
  const programa = join(carpeta, 'programa');
  writeFileSync(ir, `${PRELUDIO_DE_IR}\n\n${escribirModuloDeIr(emitirIr(comprobar(fuente)))}\n`);
  compilar(optimizacion, ir, join(carpeta, 'l_rt.o'), '-lm', '-o', programa);
  const mirar = (sale: ReturnType<typeof orden>, debe: ReturnType<typeof esperado>, como: string): void => {
    if (sale.salida === debe.salida && sale.error === debe.error) return;
    distintos.push(fuente);
    const titulo = `--- distinto con ${optimizacion} ${como}`;
    process.stderr.write(
      `${titulo}\n${fuente}\n--- LLVM\n${inspect(sale)}\n--- intérprete\n${inspect(debe)}\n`,
    );
  };
  mirar(orden(programa, '--cuenta'), esperado(fuente), 'principal');
  if (fuente.includes('regla ') && interpretar(comprobar(fuente)).inicio.fallo === null) {
    const { id, x, y, vx, vy, edad } = particula;
    const escrita = [id, x, y, vx, vy, edad].join(',');
    mirar(
      orden(programa, '--reglas', '0.1', escrita),
      esperadoConReglas(fuente, particula),
      `reglas ${escrita}`,
    );
  }
}

try {
  const [version = ''] = orden('clang', '--version').salida.split('\n');
  const c = `${ANFITRION}/l_rt.c`;
  compilar('-std=c23', '-O2', '-Wconversion', '-c', c, '-o', join(carpeta, 'l_rt.o'));
  const fijos = [...Object.values(PROGRAMAS), ...numerosDificiles()];
  // 10,1 no cabe en 32 bits: así se ve si las reglas la reciben ya redondeada.
  const primera = { id: 7n, x: 10.1, y: 1.5, vx: 2, vy: -3, edad: 0n };
  for (const fuente of fijos) for (const nivel of ['-O0', '-O2']) comparar(fuente, nivel, primera);
  const siguiente = azar(semilla);
  for (let hechos = 0; hechos < cuantos; hechos += 1) {
    const programa = programaDe(cintaDe(siguiente));
    comparar(programa, hechos % 2 === 0 ? '-O2' : '-O0', particulaDe(siguiente));
  }
  const resumen = `${fijos.length} programas fijos y ${cuantos} al azar: ${distintos.length} distintos.`;
  process.stdout.write(`${resumen}\n`);
  if (distintos.length > 0) process.exitCode = 1;
  else {
    const hoy = new Date().toISOString().slice(0, 10);
    const evidencia = {
      compilador: version,
      fecha: hoy,
      fijos: fijos.length,
      alAzar: cuantos,
      semilla,
      huella: huellaDelEmisor(),
    };
    writeFileSync(EVIDENCIA, `${JSON.stringify(evidencia, null, 2)}\n`);
  }
} finally {
  rmSync(carpeta, { recursive: true });
}
