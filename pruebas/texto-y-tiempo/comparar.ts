/**
 * Compara el motor con GCC y Clang en miles de programas al azar y guarda lo observado.
 *
 *   node pruebas/texto-y-tiempo/comparar.ts --desde 1 --hasta 3000 --hilos 3
 *   node pruebas/texto-y-tiempo/comparar.ts --revisar pruebas/texto-y-tiempo/evidencias/comparacion.jsonl
 *
 * Con `--revisar` no compila nada: aplica las reglas de `acuerdo.ts` a lo que ya está guardado y
 * escribe el mismo resumen. Sirve para cambiar una regla sin repetir la campaña.
 *
 * Cada programa se compila con cinco construcciones (oraculo.ts) y se ejecuta. Lo que imprime cada
 * una y lo que dicen sus detectores queda en `evidencias/comparacion.jsonl`, un programa por línea
 * después de una primera línea con las versiones de los compiladores. La prueba
 * `comparacion.prueba.ts` vuelve a ejecutar el motor con esas mismas semillas y exige que siga de
 * acuerdo con lo guardado, sin necesidad de compiladores.
 */
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { correr } from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import { escribir, textoPlano } from '#dominio/instrumentos/ins-texto-y-tiempo/texto.ts';
import type { Programa } from '#dominio/instrumentos/ins-texto-y-tiempo/programa.ts';
import { comparar, resumir, type Resumen, type Veredicto } from './acuerdo.ts';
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

/** Escribe las evidencias en líneas: la cabecera y después un programa en cada una. */
export function escribirEvidencias({ compiladores, ordenes, programas }: Evidencias): string {
  const lineas = [{ compiladores, ordenes }, ...programas].map((linea) => JSON.stringify(linea));
  return `${lineas.join('\n')}\n`;
}

/** Lee y comprueba el archivo de evidencias. */
export function leerEvidencias(texto: string): Evidencias {
  const [cabecera = 'null', ...programas] = texto.split('\n').filter((linea) => linea !== '');
  const datos: unknown = JSON.parse(cabecera);
  if (typeof datos !== 'object' || datos === null) throw new Error('Evidencias mal guardadas');
  const compiladores: unknown = Reflect.get(datos, 'compiladores');
  const ordenes: unknown = Reflect.get(datos, 'ordenes');
  if (typeof compiladores !== 'object' || compiladores === null || !esTexto(ordenes)) {
    throw new Error('Evidencias mal guardadas');
  }
  const gcc: unknown = Reflect.get(compiladores, 'gcc');
  const clang: unknown = Reflect.get(compiladores, 'clang');
  if (!esTexto(gcc) || !esTexto(clang)) throw new Error('Evidencias mal guardadas');
  return {
    compiladores: { gcc, clang },
    ordenes,
    programas: programas.map((linea): ProgramaGuardado => {
      const programa: unknown = JSON.parse(linea);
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

/** Cuántos programas acaban de cada manera, quién detecta qué y en qué no hay acuerdo. */
class Recuento {
  private readonly cuentas = new Map<string, { programas: number; detectados: Map<string, number> }>();
  private readonly desacuerdos: string[] = [];

  anotar(semilla: number, resumen: Resumen, veredicto: Veredicto): void {
    const cuenta = this.cuentas.get(clave(resumen)) ?? {
      programas: 0,
      detectados: new Map<string, number>(),
    };
    cuenta.programas += 1;
    for (const construccion of veredicto.detectado) {
      cuenta.detectados.set(construccion, (cuenta.detectados.get(construccion) ?? 0) + 1);
    }
    this.cuentas.set(clave(resumen), cuenta);
    if (!veredicto.acuerdan) this.desacuerdos.push(`semilla ${semilla}: ${veredicto.desacuerdos.join('; ')}`);
  }

  informe(): string {
    const lineas = [...this.cuentas.entries()].sort().map(([nombre, cuenta]) => {
      const detectados = [...cuenta.detectados.entries()]
        .map(([quien, cuantos]) => `${quien} ${cuantos}`)
        .join(', ');
      return `${nombre}: ${cuenta.programas}${detectados === '' ? '' : ` (detectan: ${detectados})`}`;
    });
    return [...lineas, `Desacuerdos: ${this.desacuerdos.length}`, ...this.desacuerdos.slice(0, 40), ''].join(
      '\n',
    );
  }
}

/** Aplica las reglas de ahora a una campaña guardada. */
async function revisar(archivo: string): Promise<void> {
  const evidencias = leerEvidencias(await readFile(archivo, 'utf8'));
  const recuento = new Recuento();
  for (const { semilla, huella, observaciones } of evidencias.programas) {
    const programa = generarPrograma(semilla);
    if (huellaDe(fuenteDe(programa)) !== huella)
      throw new Error(`La semilla ${semilla} ya no da el mismo programa`);
    const resumen = resumir(correr(programa));
    recuento.anotar(semilla, resumen, comparar(resumen, recuperar(observaciones)));
  }
  process.stdout.write(`${evidencias.programas.length} programas\n${recuento.informe()}`);
}

async function principal(): Promise<void> {
  const { values } = parseArgs({
    options: {
      desde: { type: 'string', default: '1' },
      hasta: { type: 'string', default: '3000' },
      hilos: { type: 'string', default: '3' },
      salida: { type: 'string', default: 'pruebas/texto-y-tiempo/evidencias/comparacion.jsonl' },
      revisar: { type: 'string' },
    },
  });
  if (values.revisar !== undefined) {
    await revisar(values.revisar);
    return;
  }
  const desde = Number(values.desde);
  const hasta = Number(values.hasta);
  const temporal = await mkdtemp(join(tmpdir(), 'texto-y-tiempo-'));
  const programas: ProgramaGuardado[] = [];
  const recuento = new Recuento();
  let siguiente = desde;
  const trabajar = async (): Promise<void> => {
    while (siguiente <= hasta) {
      const semilla = siguiente;
      siguiente += 1;
      const programa = generarPrograma(semilla);
      const fuente = fuenteDe(programa);
      const resumen = resumir(correr(programa));
      const observaciones = await observar(fuente, programa.lenguaje, join(temporal, String(semilla)));
      programas.push({ semilla, huella: huellaDe(fuente), observaciones: guardar(observaciones) });
      recuento.anotar(semilla, resumen, comparar(resumen, observaciones));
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
  await writeFile(values.salida, escribirEvidencias(evidencias));
  process.stdout.write(`\n${recuento.informe()}`);
}

if (import.meta.main) await principal();
