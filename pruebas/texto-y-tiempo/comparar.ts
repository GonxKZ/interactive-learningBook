/**
 * Compara el motor con GCC y Clang en miles de programas al azar y guarda lo observado.
 *
 *   node pruebas/texto-y-tiempo/comparar.ts --desde 1 --hasta 3000 --hilos 3
 *
 * Cada programa se compila con cinco construcciones (oraculo.ts) y se ejecuta. Lo que imprime cada
 * una y lo que dicen sus detectores queda en `evidencias/comparacion.json`. La prueba
 * `comparacion.prueba.ts` vuelve a ejecutar el motor con esas mismas semillas y exige que siga de
 * acuerdo con lo guardado, sin necesidad de compiladores.
 */
import { createHash } from 'node:crypto';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { correr } from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import { escribir, textoPlano } from '#dominio/instrumentos/ins-texto-y-tiempo/texto.ts';
import type { Programa } from '#dominio/instrumentos/ins-texto-y-tiempo/programa.ts';
import { comparar, resumir, type Resumen } from './acuerdo.ts';
import { generarPrograma } from '#dominio/instrumentos/ins-texto-y-tiempo/_pruebas/generador.ts';
import {
  CONSTRUCCIONES,
  observar,
  versiones,
  type Aviso,
  type ClaseDeInforme,
  type Observacion,
} from './oraculo.ts';

/** Una observación guardada en poco sitio: la salida se omite si es igual a la de la primera. */
export type ObservacionGuardada = readonly [
  construccion: string,
  salida: string | null,
  codigo: number | null,
  informe: string | null,
  linea: number | null,
  fugaBytes: number | null,
  fugaBloques: number | null,
  avisos: readonly Aviso[],
];

export interface ProgramaGuardado {
  readonly semilla: number;
  readonly huella: string;
  readonly observaciones: readonly ObservacionGuardada[];
}

export interface Evidencias {
  readonly compiladores: { readonly gcc: string; readonly clang: string };
  readonly ordenes: string;
  readonly programas: readonly ProgramaGuardado[];
}

export function fuenteDe(programa: Programa): string {
  return `${textoPlano(escribir(programa)).join('\n')}\n`;
}

export function huellaDe(fuente: string): string {
  return createHash('sha256').update(fuente).digest('hex').slice(0, 16);
}

export function guardar(observaciones: readonly Observacion[]): readonly ObservacionGuardada[] {
  const primera = observaciones[0]?.salida ?? '';
  return observaciones.map((observacion, indice) => [
    observacion.construccion,
    indice > 0 && observacion.salida === primera ? null : observacion.salida,
    observacion.codigo,
    observacion.errores === null ? observacion.informe : 'no-compila',
    observacion.linea,
    observacion.fuga?.bytes ?? null,
    observacion.fuga?.bloques ?? null,
    observacion.avisos,
  ]);
}

export function recuperar(guardadas: readonly ObservacionGuardada[]): readonly Observacion[] {
  const primera = guardadas[0]?.[1] ?? '';
  return guardadas.map(([construccion, salida, codigo, informe, linea, bytes, bloques, avisos]) => {
    const conocida = CONSTRUCCIONES.find((candidata) => candidata === construccion);
    if (conocida === undefined) throw new Error(`Construcción desconocida: ${construccion}`);
    const clase = informe === 'no-compila' ? null : informe;
    return {
      construccion: conocida,
      errores: informe === 'no-compila' ? ['no compiló'] : null,
      avisos,
      salida: salida ?? primera,
      codigo,
      informe: clase === null ? null : leerClase(clase),
      linea,
      fuga: bytes === null || bloques === null ? null : { bytes, bloques },
    };
  });
}

const CLASES: readonly ClaseDeInforme[] = [
  'heap-use-after-free',
  'stack-use-after-return',
  'stack-use-after-scope',
  'double-free',
  'bad-free',
  'segv',
  'null',
  'overflow',
  'div-zero',
  'div-overflow',
  'uninit',
  'otro',
];

function leerClase(texto: string): ClaseDeInforme {
  const clase = CLASES.find((candidata) => candidata === texto);
  if (clase === undefined) throw new Error(`Informe desconocido: ${texto}`);
  return clase;
}

const esTexto = (valor: unknown): valor is string => typeof valor === 'string';
const esCifra = (valor: unknown): valor is number => typeof valor === 'number' && Number.isInteger(valor);
const oNulo =
  <T>(es: (valor: unknown) => valor is T) =>
  (valor: unknown): valor is T | null =>
    valor === null || es(valor);

function leerAviso(valor: unknown): Aviso {
  if (!Array.isArray(valor) || valor.length !== 2) throw new Error('Aviso mal guardado');
  const lista: readonly unknown[] = valor;
  const [linea, opcion] = lista;
  if (!esCifra(linea) || !esTexto(opcion)) throw new Error('Aviso mal guardado');
  return [linea, opcion];
}

function leerObservacion(valor: unknown): ObservacionGuardada {
  if (!Array.isArray(valor) || valor.length !== 8) throw new Error('Observación mal guardada');
  const lista: readonly unknown[] = valor;
  const [construccion, salida, codigo, informe, linea, bytes, bloques, avisos] = lista;
  if (
    !esTexto(construccion) ||
    !oNulo(esTexto)(salida) ||
    !oNulo(esCifra)(codigo) ||
    !oNulo(esTexto)(informe) ||
    !oNulo(esCifra)(linea) ||
    !oNulo(esCifra)(bytes) ||
    !oNulo(esCifra)(bloques) ||
    !Array.isArray(avisos)
  ) {
    throw new Error('Observación mal guardada');
  }
  return [construccion, salida, codigo, informe, linea, bytes, bloques, avisos.map(leerAviso)];
}

/** Lee y comprueba el archivo de evidencias. */
export function leerEvidencias(texto: string): Evidencias {
  const datos: unknown = JSON.parse(texto);
  if (typeof datos !== 'object' || datos === null) throw new Error('Evidencias mal guardadas');
  const compiladores: unknown = Reflect.get(datos, 'compiladores');
  const ordenes: unknown = Reflect.get(datos, 'ordenes');
  const programas: unknown = Reflect.get(datos, 'programas');
  if (
    typeof compiladores !== 'object' ||
    compiladores === null ||
    !esTexto(ordenes) ||
    !Array.isArray(programas)
  ) {
    throw new Error('Evidencias mal guardadas');
  }
  const gcc: unknown = Reflect.get(compiladores, 'gcc');
  const clang: unknown = Reflect.get(compiladores, 'clang');
  if (!esTexto(gcc) || !esTexto(clang)) throw new Error('Evidencias mal guardadas');
  return {
    compiladores: { gcc, clang },
    ordenes,
    programas: programas.map((programa: unknown): ProgramaGuardado => {
      if (typeof programa !== 'object' || programa === null) throw new Error('Programa mal guardado');
      const semilla: unknown = Reflect.get(programa, 'semilla');
      const huella: unknown = Reflect.get(programa, 'huella');
      const observaciones: unknown = Reflect.get(programa, 'observaciones');
      if (!esCifra(semilla) || !esTexto(huella) || !Array.isArray(observaciones)) {
        throw new Error('Programa mal guardado');
      }
      return { semilla, huella, observaciones: observaciones.map(leerObservacion) };
    }),
  };
}

const clave = (resumen: Resumen): string =>
  resumen.final === 'indefinido' ? `indefinido:${resumen.motivo ?? ''}` : resumen.final;

async function principal(): Promise<void> {
  const { values } = parseArgs({
    options: {
      desde: { type: 'string', default: '1' },
      hasta: { type: 'string', default: '3000' },
      hilos: { type: 'string', default: '3' },
      salida: { type: 'string', default: 'pruebas/texto-y-tiempo/evidencias/comparacion.json' },
    },
  });
  const desde = Number(values.desde);
  const hasta = Number(values.hasta);
  const temporal = await mkdtemp(join(tmpdir(), 'texto-y-tiempo-'));
  const programas: ProgramaGuardado[] = [];
  const cuentas = new Map<string, { programas: number; detectados: Map<string, number> }>();
  const desacuerdos: string[] = [];
  let siguiente = desde;
  const trabajar = async (): Promise<void> => {
    while (siguiente <= hasta) {
      const semilla = siguiente;
      siguiente += 1;
      const programa = generarPrograma(semilla);
      const fuente = fuenteDe(programa);
      const resumen = resumir(correr(programa));
      const observaciones = await observar(fuente, programa.lenguaje, join(temporal, String(semilla)));
      const veredicto = comparar(resumen, observaciones);
      programas.push({ semilla, huella: huellaDe(fuente), observaciones: guardar(observaciones) });
      const cuenta = cuentas.get(clave(resumen)) ?? { programas: 0, detectados: new Map<string, number>() };
      cuenta.programas += 1;
      for (const construccion of veredicto.detectado) {
        cuenta.detectados.set(construccion, (cuenta.detectados.get(construccion) ?? 0) + 1);
      }
      cuentas.set(clave(resumen), cuenta);
      if (!veredicto.acuerdan) desacuerdos.push(`semilla ${semilla}: ${veredicto.desacuerdos.join('; ')}`);
      if (semilla % 100 === 0) process.stdout.write(`${semilla} `);
    }
  };
  await Promise.all(Array.from({ length: Number(values.hilos) }, trabajar));
  programas.sort((a, b) => a.semilla - b.semilla);
  const evidencias: Evidencias = {
    compiladores: await versiones(),
    ordenes: 'node pruebas/texto-y-tiempo/comparar.ts',
    programas,
  };
  await writeFile(values.salida, `${JSON.stringify(evidencias)}\n`);
  process.stdout.write('\n');
  for (const [nombre, cuenta] of [...cuentas.entries()].sort()) {
    const detectados = [...cuenta.detectados.entries()]
      .map(([quien, cuantos]) => `${quien} ${cuantos}`)
      .join(', ');
    process.stdout.write(
      `${nombre}: ${cuenta.programas}${detectados === '' ? '' : ` (detectan: ${detectados})`}\n`,
    );
  }
  process.stdout.write(`Desacuerdos: ${desacuerdos.length}\n${desacuerdos.slice(0, 40).join('\n')}\n`);
}

if (import.meta.main) await principal();
