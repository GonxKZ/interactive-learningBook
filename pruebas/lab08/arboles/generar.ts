/**
 * Contrasta el árbol rojinegro, el B-tree y el array ordenado con el mismo programa escrito en C++ y grabado
 * con lackey, acceso por acceso, y guarda en `resultados.json` la huella de cada caso. Comprueba además que el
 * árbol rojinegro del programa queda, después de cada operación, como el de `std::set`.
 *
 *   node pruebas/lab08/arboles/generar.ts [casos]
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cerrarContraste } from '../comun/contraste.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import { grabar } from '../comun/lackey.ts';
import { SEMILLA, generarCasos } from './casos.ts';
import type { Caso } from './casos.ts';
import { observarMotor } from './observar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const casos = generarCasos(Number(process.argv[2] ?? 1000));

const ESTRATEGIAS = ['rojinegro', 'b', 'ordenado'];
const TIPOS = ['poner', 'buscar', 'quitar', 'recorrer'];
/** Hasta dónde llega la memoria de un caso. Lo demás son la pila y las variables del programa. */
const MONTON = 64 * 1024;

function cabecera(lista: readonly Caso[]): string {
  let primera = 0;
  const filas = lista.map(({ forma: { estrategia, hijos }, operaciones }) => {
    const fila = `{${[ESTRATEGIAS.indexOf(estrategia), hijos, primera, operaciones.length].join(', ')}}`;
    primera += operaciones.length;
    return fila;
  });
  const operaciones = lista.flatMap((caso) => caso.operaciones);
  return [
    `static const Caso CASOS[] = {${filas.join(',')}};`,
    `static const Operacion OPERACIONES[] = {${operaciones.map(({ tipo, clave }) => `{${TIPOS.indexOf(tipo)}, ${clave}}`).join(',')}};`,
  ].join('\n');
}

const { operaciones, salida } = await grabar({
  fuente: join(CARPETA, 'programa.cpp'),
  generados: { 'casos.hpp': cabecera(casos) },
  simbolos: [],
});

const lineas = salida.trimEnd().split('\n');
const deLosCasos = lineas.filter((linea) => !linea.startsWith('set '));
const formasDeSet = lineas.filter((linea) => linea.startsWith('set ')).map((linea) => linea.slice(4));

let siguiente = 0;
let comoSet = 0;
const programa = casos.map(({ forma, operaciones: suyas }, caso) => {
  const [origen = '0', ...resto] = deLosCasos[caso]?.split(' ') ?? [];
  if (forma.estrategia === 'rojinegro') {
    if (resto.at(-1) !== formasDeSet[comoSet])
      throw new Error(`En el caso ${caso}, el árbol no queda como el de std::set.`);
    comoSet += 1;
  }
  return suyas.map((_, orden): OperacionObservada => {
    const grabada = operaciones[siguiente] ?? [];
    siguiente += 1;
    return {
      accesos: grabada.flatMap(({ tipo, direccion, bytes }) => {
        const desplazamiento = direccion - Number(origen);
        return desplazamiento >= 0 && desplazamiento < MONTON ? [{ tipo, desplazamiento, bytes }] : [];
      }),
      resultado: resto[orden] ?? 'nada',
    };
  });
});
process.stdout.write(`${comoSet} árboles rojinegros iguales a los de std::set\n`);

cerrarContraste({
  carpeta: CARPETA,
  semilla: SEMILLA,
  motor: casos.map(observarMotor),
  programa,
  contar: (caso, orden) =>
    `${JSON.stringify(casos[caso]?.forma)} ${JSON.stringify(casos[caso]?.operaciones[orden])}`,
});
