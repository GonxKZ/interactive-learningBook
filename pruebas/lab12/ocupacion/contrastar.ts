/**
 * Mide en la GPU de la máquina los kernels de la mesa `ocupacion` y cuántos bloques caben en un SM.
 *
 *   node pruebas/lab12/ocupacion/contrastar.ts
 *
 * Los registros los dice CUDA, y lo que se derrama se cuenta en el ensamblador. Con eso escribe `compilados.ts`, que
 * es lo que la mesa sabe del compilador. Los tiempos quedan en `medido.json`, también los de cada cosa por separado, y `contraste.prueba.ts` los compara
 * con el simulador sin necesitar la GPU. Son ciclos de la GPU, así que no dependen de cómo vaya el procesador.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import { compilar, ejecutar, entorno, herramientas, huella } from '../comun/gpu.ts';
import type { Caben, Lanzado, Medido } from './medido.ts';

const OPCIONES = ['-O3', '-arch=sm_89', '-std=c++20'];
/** Pasos que hay en cada vuelta del bucle de una tesela. */
const SEGUIDOS = 4;
const AISLAMIENTO =
  'flock sobre el cerrojo de la GPU y nice -n 10; una vuelta de calentamiento y cuatro repeticiones, y la mediana de todos los SM';

const [almacen, turnos, sueltos] = [
  new URL('./almacen.cu', import.meta.url),
  new URL('./turnos.cu', import.meta.url),
  new URL('./tiempos.cu', import.meta.url),
];

async function guardar(destino: string, texto: string, parser: 'json' | 'typescript'): Promise<void> {
  const url = new URL(destino, import.meta.url);
  writeFileSync(url, await format(texto, { ...((await resolveConfig(url)) ?? {}), parser }));
}

const filas = (salida: string): readonly (readonly [string, ...number[]])[] =>
  salida
    .trim()
    .split('\n')
    .map((linea) => {
      const [nombre = '', ...cifras] = linea.split(' ');
      return [nombre, ...cifras.map(Number)];
    });

/** De cada tamaño de bloque, los registros en los que cambia el número de bloques que caben. */
function resumir(todas: readonly (readonly [string, ...number[]])[]): Caben[] {
  const porBloque = new Map<string, { hilos: number; compartida: number; tramos: [number, number][] }>();
  for (const [que, registros = 0, hilos = 0, compartida = 0, bloques = 0] of todas) {
    if (que !== 'caben') continue;
    const clave = `${String(hilos)} ${String(compartida)}`;
    const suyo = porBloque.get(clave) ?? { hilos, compartida, tramos: [] };
    porBloque.set(clave, suyo);
    if (suyo.tramos.at(-1)?.[1] !== bloques) suyo.tramos.push([registros, bloques]);
  }
  return [...porBloque.values()];
}

/** Las idas y venidas a la memoria en cada paso del bucle principal de un kernel, contadas en su ensamblador. */
function derrames(ensamblador: string): ReadonlyMap<string, number> {
  const cuenta = new Map<string, number>();
  for (const funcion of ensamblador.split('Function : ').slice(1)) {
    const [, tamano, tope] = /^_Z\d+teselaILi(\d+)ELi(\d+)E/u.exec(funcion) ?? [];
    if (tamano === undefined || tope === undefined) continue;
    const instrucciones = [...funcion.matchAll(/\/\*([0-9a-f]{4,5})\*\/\s+(.*?);/gu)].map(
      ([, direccion = '', texto = '']) => ({ direccion: Number.parseInt(direccion, 16), texto }),
    );
    // El bucle principal es el que da el salto más largo hacia atrás.
    const saltos = instrucciones.flatMap(({ direccion, texto }) => {
      const destino = /BRA\S*\s.*?0x([0-9a-f]+)/u.exec(texto)?.[1];
      const a = destino === undefined ? direccion : Number.parseInt(destino, 16);
      return a < direccion ? [{ desde: a, hasta: direccion }] : [];
    });
    const [bucle] = saltos.sort((x, y) => y.hasta - y.desde - (x.hasta - x.desde));
    if (bucle === undefined) throw new Error(`El kernel de ${tamano} no tiene bucle`);
    const suyas = instrucciones.filter(
      ({ direccion, texto }) =>
        direccion >= bucle.desde && direccion <= bucle.hasta && /\b(?:LDL|STL)\b/u.test(texto),
    );
    cuenta.set(tope === '255' ? `tesela-${tamano}` : `tesela-${tamano}-${tope}`, suyas.length / 2 / SEGUIDOS);
  }
  return cuenta;
}

const versiones = herramientas();
process.stdout.write(`Midiendo en ${versiones.gpu}…\n`);
const deAlmacen = filas(ejecutar(compilar(almacen, OPCIONES), ''));
const binario = compilar(turnos, OPCIONES);
const deTiempos = filas(ejecutar(compilar(sueltos, OPCIONES), ''));
/** Los ciclos de algo que se ha medido suelto. Los de la pila llevan delante los SM que trabajaban. */
const suelto = (que: string, cual = 0): number[] =>
  deTiempos.filter(([nombre]) => nombre === que).map((fila) => Number(fila[cual + 1]));
const vayYVienen = derrames(
  execFileSync('cuobjdump', ['-sass', binario], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }),
);
const lanzados = filas(ejecutar(binario, '')).map(
  ([clave, registros = 0, , pedidos = 0, caben = 0, cuentas = 0, sms = 0, ...fines]): Lanzado => {
    if (sms === 0) throw new Error(`Ningún SM ha recibido ${String(pedidos)} bloques de «${clave}»`);
    return { clave, registros, pedidos, caben, cuentas, fines };
  },
);
const medido: Medido = {
  huellas: { almacen: huella(almacen), turnos: huella(turnos), tiempos: huella(sueltos) },
  entorno: { ...entorno(versiones, OPCIONES.join(' '), AISLAMIENTO) },
  reservada: deAlmacen.find(([que]) => que === 'reservada')?.[1] ?? Number.NaN,
  registros: [...new Set(deAlmacen.flatMap(([que, r]) => (que === 'caben' && r !== undefined ? [r] : [])))],
  caben: resumir(deAlmacen),
  juntos: deAlmacen.flatMap(([que, registros = 0, hilos = 0, previstos = 0, vistos = 0]) =>
    que === 'juntos' ? [{ registros, hilos, previstos, vistos }] : [],
  ),
  tiempos: {
    cuenta: suelto('cuenta'),
    lectura: suelto('lectura'),
    leer: suelto('leer'),
    traer: suelto('traer', 1),
    guardar: suelto('guardar', 1),
  },
  acaban: deTiempos.flatMap(([que, bloques = 0, warps = 0, ...fines]) =>
    que === 'acaban' ? [{ bloques, warps, fines }] : [],
  ),
  lanzados,
};
await guardar('./medido.json', JSON.stringify(medido), 'json');

// De un mismo programa con más registros de los que necesita, cuenta el que menos usa.
const compilados = Object.fromEntries(
  [...new Set(lanzados.map(({ clave }) => clave))].map((clave) => [
    clave,
    {
      registros: Math.min(...lanzados.filter((uno) => uno.clave === clave).map(({ registros }) => registros)),
      derramados: vayYVienen.get(clave) ?? 0,
    },
  ]),
);
await guardar(
  '../../../src/domain/laboratorios/lab12/ocupacion/compilados.ts',
  `/**
 * Lo que hace nvcc ${versiones.nvcc} con cada kernel. Lo escribe \`pruebas/lab12/ocupacion/contrastar.ts\`: no se edita a
 * mano.
 */
import type { Compilado } from './programa.ts';

export const COMPILADOS: Readonly<Record<string, Compilado>> = ${JSON.stringify(compilados)};
`,
  'typescript',
);
process.stdout.write('Guardados medido.json y compilados.ts.\n');
