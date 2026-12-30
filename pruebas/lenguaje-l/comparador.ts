/**
 * Traduce programas de L escritos al azar, los ejecuta en esta máquina y comprueba que hacen lo mismo que el
 * intérprete: lo que escriben, dónde fallan y cuánto presupuesto gastan. Necesita `clang`, así que no lo hace la
 * integración continua: deja lo que ha comprobado en un archivo, con una huella de lo que se ha traducido.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspect } from 'node:util';
import { comprobar } from '../../src/domain/lenguaje-l/_pruebas/implementaciones.ts';
import { programaDe } from '../../src/domain/lenguaje-l/_pruebas/programas-al-azar.ts';
import type { ProgramaComprobado } from '../../src/domain/lenguaje-l/analisis.ts';
import {
  PROGRAMAS,
  ejecutar,
  interpretar,
  moverParticulas,
  type Particula,
} from '../../src/domain/lenguaje-l/index.ts';
import { ANFITRION, azar, cintaDe, numerosDificiles, particulaDe } from './evidencia-de-llvm.ts';

export interface Traduccion {
  /** El nombre del archivo, que le dice a Clang qué lleva dentro: `programa.ll` o `programa.s`. */
  readonly archivo: string;
  readonly texto: string;
  readonly opciones: readonly string[];
}
export interface Comparacion {
  readonly evidencia: string;
  readonly huella: () => string;
  /** De qué maneras se traduce cada programa de referencia. Con los del azar se van turnando. */
  readonly maneras: readonly (readonly [string, (programa: ProgramaComprobado) => Traduccion])[];
}

interface Salida {
  readonly salida: string;
  readonly error: string;
}

function orden(
  programa: string,
  ...argumentos: readonly string[]
): Salida & { readonly codigo: number | null } {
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
function esperado(comprobado: ProgramaComprobado): Salida {
  const { salida, fallo, gastado } = ejecutar(interpretar, comprobado);
  const aviso =
    fallo === null ? '' : `${fallo.clase} en la línea ${fallo.sitio.linea}, columna ${fallo.sitio.columna}\n`;
  return { salida: conSalto(salida), error: `${aviso}gastado: ${gastado}\n` };
}

function esperadoConReglas(comprobado: ProgramaComprobado, particula: Particula): Salida {
  const cargado = interpretar(comprobado);
  const { salida, fallos, particulas } = moverParticulas(cargado, [particula], 0.1);
  const [{ id, x, y, vx, vy, edad } = particula] = particulas;
  const [fallida] = fallos;
  const enTexto = (numero: number): string =>
    Number.isNaN(numero) ? 'nan' : String(numero).replace('Infinity', 'inf');
  const linea = [id, ...[x, y, vx, vy].map(enTexto), edad].join(' ');
  const { clase, sitio } = fallida?.fallo ?? { clase: null, sitio: { linea: 0, columna: 0 } };
  return {
    salida: conSalto([...cargado.inicio.salida, ...salida, linea]),
    error: clase === null ? '' : `${clase} en la línea ${sitio.linea}, columna ${sitio.columna}\n`,
  };
}

/** Recibe de la línea de órdenes cuántos programas al azar y con qué semilla. */
export function comparar({ evidencia, huella, maneras }: Comparacion): void {
  const [cuantos = 300, semilla = 1] = process.argv.slice(2).map(Number);
  const carpeta = mkdtempSync(join(tmpdir(), 'l-compilado-'));
  const distintos: string[] = [];

  const probar = (
    fuente: string,
    [nombre, traducir]: Comparacion['maneras'][number],
    particula: Particula,
  ): void => {
    const comprobado = comprobar(fuente);
    const { archivo, texto, opciones } = traducir(comprobado);
    const ejecutable = join(carpeta, 'programa');
    const mirar = (sale: Salida, debe: Salida, como: string): void => {
      if (sale.salida === debe.salida && sale.error === debe.error) return;
      distintos.push(fuente);
      const titulo = `--- distinto con ${nombre}, ${como}`;
      process.stderr.write(
        `${titulo}\n${fuente}\n--- compilado\n${inspect(sale)}\n--- intérprete\n${inspect(debe)}\n`,
      );
    };
    writeFileSync(join(carpeta, archivo), texto);
    compilar(...opciones, join(carpeta, archivo), join(carpeta, 'l_rt.o'), '-lm', '-o', ejecutable);
    mirar(orden(ejecutable, '--cuenta'), esperado(comprobado), 'principal');
    if (fuente.includes('regla ') && interpretar(comprobado).inicio.fallo === null) {
      const { id, x, y, vx, vy, edad } = particula;
      const escrita = [id, x, y, vx, vy, edad].join(',');
      mirar(
        orden(ejecutable, '--reglas', '0.1', escrita),
        esperadoConReglas(comprobado, particula),
        `reglas ${escrita}`,
      );
    }
  };

  try {
    const [compilador = ''] = orden('clang', '--version').salida.split('\n');
    const enC = `${ANFITRION}/l_rt.c`;
    compilar('-std=c23', '-O2', '-Wconversion', '-c', enC, '-o', join(carpeta, 'l_rt.o'));
    const fijos = [...Object.values(PROGRAMAS), ...numerosDificiles()];
    // 10,1 no cabe en 32 bits: así se ve si las reglas la reciben ya redondeada.
    const primera = { id: 7n, x: 10.1, y: 1.5, vx: 2, vy: -3, edad: 0n };
    for (const fuente of fijos) for (const manera of maneras) probar(fuente, manera, primera);
    const siguiente = azar(semilla);
    for (let hechos = 0; hechos < cuantos; hechos += 1) {
      const manera = maneras[hechos % maneras.length];
      const programa = programaDe(cintaDe(siguiente));
      if (manera !== undefined) probar(programa, manera, particulaDe(siguiente));
    }
    process.stdout.write(
      `${fijos.length} programas fijos y ${cuantos} al azar: ${distintos.length} distintos.\n`,
    );
    if (distintos.length > 0) {
      process.exitCode = 1;
      return;
    }
    const fecha = new Date().toISOString().slice(0, 10);
    const hecho = { compilador, fecha, fijos: fijos.length, alAzar: cuantos, semilla, huella: huella() };
    writeFileSync(evidencia, `${JSON.stringify(hecho, null, 2)}\n`);
  } finally {
    rmSync(carpeta, { recursive: true });
  }
}
