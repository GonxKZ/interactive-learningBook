/**
 * Contrasta el motor del conjunto con el mismo programa escrito en C++ y grabado con lackey, acceso por
 * acceso, y guarda en `resultados.json` la huella de cada caso.
 *
 *   node pruebas/lab08/conjunto-disperso/generar.ts [casos]
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Operacion } from '#dominio/laboratorios/lab08/conjunto-disperso/modelo.ts';
import { diferencias, huella } from '../comun/huella.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import { OPCIONES, grabar, versiones } from '../comun/lackey.ts';
import { CASILLAS, SEMILLA, UNIVERSO, generarCasos } from './casos.ts';
import type { Caso } from './casos.ts';
import { observarMotor } from './observar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const cuantos = Number(process.argv[2] ?? 1000);

const TIPOS = [
  'meter',
  'quitar',
  'contiene',
  'vaciar',
  'recorrer',
  'adelante',
  'atras',
  'crear',
  'destruir',
  'usar',
];

function enC(operacion: Operacion): string {
  const tipo = TIPOS.indexOf(operacion.tipo === 'quitar-pares' ? operacion.sentido : operacion.tipo);
  const valor =
    'valor' in operacion
      ? operacion.valor
      : 'ranura' in operacion
        ? operacion.ranura
        : 'handle' in operacion
          ? operacion.handle.ranura
          : 0;
  return `{${tipo}, ${valor}, ${'handle' in operacion ? operacion.handle.generacion : 0}}`;
}

function cabecera(casos: readonly Caso[]): string {
  let primera = 0;
  const filas = casos.map(({ estructura, sucia, bits, semilla, operaciones }) => {
    const fila = `{${['disperso', 'bits', 'hash'].indexOf(estructura)}, ${sucia ? 1 : 0}, ${bits}, ${semilla}u, ${primera}, ${operaciones.length}}`;
    primera += operaciones.length;
    return fila;
  });
  return [
    `constexpr u32 UNIVERSO = ${UNIVERSO};`,
    `constexpr u32 CASILLAS = ${CASILLAS};`,
    `static const Caso CASOS[] = {${filas.join(',')}};`,
    `static const Operacion OPERACIONES[] = {${casos.flatMap(({ operaciones }) => operaciones.map(enC)).join(',')}};`,
  ].join('\n');
}

const casos = generarCasos(cuantos);
const { operaciones, salida, simbolos } = await grabar({
  fuente: join(CARPETA, 'programa.cpp'),
  generados: { 'casos.hpp': cabecera(casos) },
  simbolos: ['memoria'],
});
const memoria = simbolos['memoria'] ?? 0;
const resultados = salida.trimEnd().split('\n');

let siguiente = 0;
const programa = casos.map(({ operaciones: suyas }) =>
  suyas.map((): OperacionObservada => {
    const orden = siguiente;
    siguiente += 1;
    return {
      // Las direcciones por debajo o por encima de la estructura son la pila y las variables del programa.
      accesos: (operaciones[orden] ?? []).flatMap(({ tipo, direccion, bytes }) => {
        const desplazamiento = direccion - memoria;
        return desplazamiento >= 0 && desplazamiento < 4096 ? [{ tipo, desplazamiento, bytes }] : [];
      }),
      resultado: resultados[orden] ?? 'nada',
    };
  }),
);

const motor = casos.map(observarMotor);
const distintas = diferencias(motor, programa);
for (const { caso, operacion, motor: suya, programa: otra } of distintas.slice(0, 5)) {
  process.stderr.write(
    `Caso ${caso} (${casos[caso]?.estructura ?? ''}), operación ${operacion} (${JSON.stringify(casos[caso]?.operaciones[operacion])}):\n  motor    ${suya}\n  programa ${otra}\n`,
  );
}
const resumen = {
  ...versiones(),
  opciones: OPCIONES.join(' '),
  semilla: SEMILLA,
  casos: casos.length,
  operaciones: siguiente,
  accesos: programa.flat().reduce((suma, { accesos }) => suma + accesos.length, 0),
  distintas: distintas.length,
  huellas: programa.map(huella),
};
process.stdout.write(
  `${resumen.casos} casos, ${resumen.operaciones} operaciones, ${resumen.accesos} accesos, ${resumen.distintas} casos distintos\n`,
);
if (distintas.length > 0) process.exitCode = 1;
else writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resumen, null, 2)}\n`);
