/**
 * Contraste de la mesa `canal`. Se repite con `node pruebas/lab02/canal/contrastar.ts`.
 *
 * 1. Programas al azar: el cauce y el segundo intérprete, que lee las palabras de 32 bits y se escribió sin
 *    mirar el primero, tienen que dejar los mismos registros, la misma memoria y la misma parada. Cada caso
 *    usa una de las 48 combinaciones del cauce.
 * 2. Los cuadros de las fuentes, celda a celda (`cuadros.ts`).
 */
import { writeFileSync } from 'node:fs';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { BYTES_DE_DATOS, LIMITE_DE_PASOS, generarCaso } from '../riscv/generador.ts';
import { ejecutarBinario } from '../riscv/interprete-independiente.ts';
import { CUADROS, correrCanal, diferenciasDelCuadro } from './cuadros.ts';

export const SEMILLA = 20261221;
const CASOS = 2400;

const ETAPAS_DEL_SALTO = ['id', 'ex', 'mem'] as const;

/** La combinación número `indice`, de 0 a 47: cada opción del cauce se elige con una cifra. */
export function combinacion(indice: number): Omit<ConfiguracionDeCanal, 'programa'> {
  return {
    adelantamiento: indice % 2 === 0,
    segmentado: Math.floor(indice / 2) % 2 === 0,
    puertoUnicoDeMemoria: Math.floor(indice / 4) % 2 === 1,
    bancoEnDosMitades: Math.floor(indice / 8) % 2 === 0,
    resolucionDeSalto: ETAPAS_DEL_SALTO[Math.floor(indice / 16) % 3] ?? 'ex',
    detectaRiesgos: true,
  };
}

export interface Comparacion {
  readonly fin: EstadoDeCanal;
  readonly diferencias: readonly string[];
}

export function compararCaso(semilla: number, indice: number): Comparacion {
  const { fuente, datos } = generarCaso(semilla, indice);
  const ensamblado = ensamblar(fuente);
  if (!ensamblado.correcto) throw new Error(`El caso ${String(indice)} no se puede ensamblar`);
  const palabras = ensamblado.programa.instrucciones.map(({ palabra }) => palabra);
  const otro = ejecutarBinario(palabras, datos, BYTES_DE_DATOS, LIMITE_DE_PASOS);
  const cauce = combinacion(indice % 48);
  const fin = correrCanal({ ...cauce, programa: fuente, datos, bytesDeDatos: BYTES_DE_DATOS });
  const iguales: Readonly<Record<string, boolean>> = {
    parada: JSON.stringify(fin.parada) === JSON.stringify(otro.parada),
    retiradas: fin.cuentas.retiradas === otro.retiradas,
    x: JSON.stringify(fin.x) === JSON.stringify(otro.x),
    f: JSON.stringify(fin.f) === JSON.stringify(otro.f),
    memoria: JSON.stringify(fin.memoria.paginas.flat()) === JSON.stringify(otro.memoria),
  };
  return { fin, diferencias: Object.keys(iguales).filter((que) => iguales[que] === false) };
}

function contrastar(): void {
  let instrucciones = 0;
  let ciclos = 0;
  const distintos: string[] = [];
  for (let indice = 0; indice < CASOS; indice += 1) {
    const { fin, diferencias } = compararCaso(SEMILLA, indice);
    instrucciones += fin.cuentas.retiradas;
    ciclos += fin.ciclo;
    if (diferencias.length > 0) distintos.push(`caso ${String(indice)}: ${diferencias.join(', ')}`);
  }
  const cuadros = CUADROS.map((cuadro) => ({
    fuente: cuadro.fuente,
    describe: cuadro.describe,
    celdas: Object.values(cuadro.filas).reduce((total, fila) => total + Object.keys(fila).length, 0),
    diferencias: diferenciasDelCuadro(cuadro),
    ...(cuadro.nota === undefined ? {} : { nota: cuadro.nota }),
  }));
  const resumen = {
    orden: 'node pruebas/lab02/canal/contrastar.ts',
    contra: 'pruebas/lab02/riscv/interprete-independiente.ts',
    semilla: SEMILLA,
    casos: CASOS,
    combinacionesDelCauce: 48,
    instrucciones,
    ciclos,
    distintos,
    cuadros,
  };
  writeFileSync(new URL('./resultados.json', import.meta.url), `${JSON.stringify(resumen, null, 2)}\n`);
  const iguales = cuadros.filter(({ diferencias }) => diferencias.length === 0).length;
  const detalle = [
    ...distintos.slice(0, 5),
    ...cuadros.flatMap(({ fuente, diferencias }) => diferencias.map((cual) => `${fuente}: ${cual}`)),
  ];
  process.stdout.write(
    `${[
      `${String(CASOS)} programas, ${String(instrucciones)} instrucciones y ${String(ciclos)} ciclos: ${String(distintos.length)} distintos.`,
      `${String(iguales)} de ${String(cuadros.length)} cuadros iguales.`,
      ...detalle,
    ].join('\n')}\n`,
  );
  if (distintos.length > 0 || cuadros.some(({ diferencias }) => diferencias.length > 0)) process.exitCode = 1;
}

if (process.argv[1] !== undefined && import.meta.filename === process.argv[1]) contrastar();
