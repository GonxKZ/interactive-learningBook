/**
 * Contrasta las cinco maneras de sumar intervalos con el mismo programa escrito en C++ y grabado con lackey,
 * acceso por acceso, y guarda en `resultados.json` la huella de cada caso.
 *
 *   node pruebas/lab08/intervalos/generar.ts [casos]
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESTRATEGIAS } from '#dominio/laboratorios/lab08/intervalos/modelo.ts';
import { cerrarContraste } from '../comun/contraste.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import { grabar } from '../comun/lackey.ts';
import { ELEMENTOS, SEMILLA, generarCasos } from './casos.ts';
import type { Caso } from './casos.ts';
import { observarMotor } from './observar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const casos = generarCasos(Number(process.argv[2] ?? 1000));

function cabecera(lista: readonly Caso[]): string {
  let primera = 0;
  let primerValor = 0;
  const filas = lista.map(({ forma: { estrategia, inicial }, operaciones }) => {
    const fila = [ESTRATEGIAS.indexOf(estrategia), inicial.length, primerValor, primera, operaciones.length];
    primera += operaciones.length;
    primerValor += inicial.length;
    return `{${fila.join(', ')}}`;
  });
  const operaciones = lista
    .flatMap((caso) => caso.operaciones)
    .map(({ tipo, desde, hasta, cuanto }) => `{${[tipo === 'anadir', desde, hasta, cuanto].join(', ')}}`);
  return [
    `constexpr u32 ELEMENTOS = ${ELEMENTOS};`,
    `static const Caso CASOS[] = {${filas.join(',')}};`,
    `static const i64 VALORES[] = {${lista.flatMap(({ forma }) => forma.inicial).join(',')}};`,
    `static const Operacion OPERACIONES[] = {${operaciones.join(',')}};`,
  ].join('\n');
}

const { operaciones, salida, simbolos } = await grabar({
  fuente: join(CARPETA, 'programa.cpp'),
  generados: { 'casos.hpp': cabecera(casos) },
  simbolos: ['_ZL1t', '_ZL1c'],
});
const resultados = salida.trimEnd().split(/\s+/u);

let siguiente = 0;
const programa = casos.map(({ forma, operaciones: suyas }) => {
  const conNotas = forma.estrategia === 'notas';
  const origen = simbolos[conNotas ? '_ZL1c' : '_ZL1t'] ?? 0;
  const bytesQueOcupa = 2 * ELEMENTOS * (conNotas ? 16 : 8);
  return suyas.map((): OperacionObservada => {
    const grabada = operaciones[siguiente] ?? [];
    const resultado = resultados[siguiente] ?? 'nada';
    siguiente += 1;
    return {
      accesos: grabada.flatMap(({ tipo, direccion, bytes }) => {
        const desplazamiento = direccion - origen;
        return desplazamiento >= 0 && desplazamiento < bytesQueOcupa ? [{ tipo, desplazamiento, bytes }] : [];
      }),
      resultado,
    };
  });
});

cerrarContraste({
  carpeta: CARPETA,
  semilla: SEMILLA,
  motor: casos.map(observarMotor),
  programa,
  contar: (caso, orden) =>
    `${casos[caso]?.forma.estrategia ?? ''} ${JSON.stringify(casos[caso]?.operaciones[orden])}`,
});
