/**
 * Contrasta las cuatro tablas con el mismo programa escrito en C++ y grabado con lackey, acceso por acceso,
 * y guarda en `resultados.json` la huella de cada caso.
 *
 *   node pruebas/lab08/tablas/generar.ts [casos]
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { OperacionObservada } from '../comun/huella.ts';
import { cerrarContraste } from '../comun/contraste.ts';
import { grabar } from '../comun/lackey.ts';
import { SEMILLA, generarCasos } from './casos.ts';
import type { Caso } from './casos.ts';
import { observarMotor } from './observar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const casos = generarCasos(Number(process.argv[2] ?? 1000));

const ESTRATEGIAS = ['listas', 'lineal', 'robin-hood', 'control'];
const BORRADOS = ['lapidas', 'desplazar', 'a-lo-bruto'];
const TIPOS = ['poner', 'buscar', 'quitar'];
/** Hasta dónde llega el montón de un caso. Lo demás son la pila y las variables del programa. */
const MONTON = 64 * 1024;

function cabecera(lista: readonly Caso[]): string {
  let primera = 0;
  const filas = lista.map(({ forma, operaciones }) => {
    const { estrategia, borrado, deUnVistazo, bitsDeEtiqueta, montonUsado, capacidad, carga, semilla } =
      forma;
    const campos = [
      ESTRATEGIAS.indexOf(estrategia),
      BORRADOS.indexOf(borrado),
      Number(deUnVistazo),
      bitsDeEtiqueta,
      Number(montonUsado),
      capacidad,
      carga * 10,
      semilla,
      primera,
      operaciones.length,
    ];
    primera += operaciones.length;
    return `{${campos.join(', ')}}`;
  });
  const operaciones = lista.flatMap((caso) => caso.operaciones);
  return [
    `constexpr int MAXIMO_DE_OPERACIONES = ${Math.max(...lista.map((caso) => caso.operaciones.length))};`,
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
let siguiente = 0;
const programa = casos.map(({ operaciones: suyas }, caso) => {
  const [origen = '0', resultados = ''] = lineas[caso]?.split(' ') ?? [];
  return suyas.map((_, orden): OperacionObservada => {
    const grabada = operaciones[siguiente] ?? [];
    siguiente += 1;
    return {
      accesos: grabada.flatMap(({ tipo, direccion, bytes }) => {
        const desplazamiento = direccion - Number(origen);
        return desplazamiento >= 0 && desplazamiento < MONTON ? [{ tipo, desplazamiento, bytes }] : [];
      }),
      resultado: resultados[orden] ?? 'nada',
    };
  });
});

cerrarContraste({
  carpeta: CARPETA,
  semilla: SEMILLA,
  motor: casos.map(observarMotor),
  programa,
  contar: (caso, orden) =>
    `${JSON.stringify(casos[caso]?.forma)} ${JSON.stringify(casos[caso]?.operaciones[orden])}`,
});
