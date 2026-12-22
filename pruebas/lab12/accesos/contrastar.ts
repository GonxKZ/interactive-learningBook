/**
 * Contraste de la mesa de los accesos con la GPU de la máquina.
 *
 *   node pruebas/lab12/accesos/contrastar.ts             mide y guarda medido.json y medidas.json
 *   node pruebas/lab12/accesos/contrastar.ts --azar 500  con menos lecturas al azar
 *
 * Mide cuántos sectores le cuesta a la GPU cada lectura de `casos.ts`, repetida por hasta un millón de
 * warps. `contraste.prueba.ts` compara después cada medida con los sectores del modelo sin necesitar la GPU.
 */
import { parseArgs } from 'node:util';
import type { Medicion, PuntoMedido } from '#dominio/evidencia/evidencia.ts';
import { compilar, ejecutar, entorno, guardar, herramientas, huella, mediana } from '../comun/gpu.ts';
import { AL_AZAR, SEMILLA, casos, entradaDe, huellaDeLosCasos } from './casos.ts';

const FUENTE = new URL('./accesos.cu', import.meta.url);
const OPCIONES = ['-O3', '-arch=sm_89', '-std=c++17', '-lnvidia-ml'];
const AISLAMIENTO =
  'flock sobre el cerrojo de la GPU y nice -n 10; 1728 warps con ocho cargas en vuelo cada uno y hasta 2 GiB de memoria; se repite hasta que tres repeticiones coinciden en un 1 %, cada una entre dos lecturas de referencia que también coinciden';

const { values } = parseArgs({ options: { azar: { type: 'string', default: String(AL_AZAR) } } });
const alAzar = Number(values.azar);

/** Lecturas de cada tanda. Entre una y otra se suelta el cerrojo, para no tener a los demás esperando. */
const TANDA = 250;

const lista = casos(alAzar);
const versiones = herramientas();
const binario = compilar(FUENTE, OPCIONES);

/** Los números de una línea, que tiene que tener al menos uno. */
function numeros(linea: string): [number, ...number[]] {
  const [primero, ...resto] = linea.trim().split(/\s+/u).map(Number);
  if (primero === undefined || ![primero, ...resto].every(Number.isFinite)) {
    throw new Error(`No se entiende la línea «${linea}»`);
  }
  return [primero, ...resto];
}

const sectores: [number, ...number[]][] = [];
const ciclosDeCadaTanda: number[] = [];
for (let desde = 0; desde < lista.length; desde += TANDA) {
  const tanda = lista.slice(desde, desde + TANDA);
  process.stdout.write(`Midiendo ${desde + tanda.length} de ${lista.length} lecturas en ${versiones.gpu}…\n`);
  const lineas = ejecutar(binario, entradaDe(tanda)).trim().split('\n');
  const referencia = /^referencia (\S+)$/u.exec(lineas.pop() ?? '')?.[1];
  if (lineas.length !== tanda.length || referencia === undefined) {
    throw new Error(`Se esperaban ${tanda.length} lecturas y han salido ${lineas.length}`);
  }
  sectores.push(...lineas.map(numeros));
  ciclosDeCadaTanda.push(...numeros(referencia));
}
const ciclosPorSector = mediana(ciclosDeCadaTanda);

const fuente = huella(FUENTE);
const lugar = entorno(versiones, OPCIONES.join(' '), AISLAMIENTO);
await guardar(new URL('./medido.json', import.meta.url), {
  programa: 'accesos.cu',
  huella: fuente,
  herramientas: versiones,
  entorno: lugar,
  semilla: SEMILLA,
  alAzar,
  huellaDeLosCasos: huellaDeLosCasos(lista),
  ciclosPorSector: { mediana: ciclosPorSector, tandas: ciclosDeCadaTanda },
  sectores,
});

const [primero, ...resto] = lista.flatMap(({ grupo, bytes, desplazamientos }, posicion): PuntoMedido[] => {
  const [primera, ...otras] = sectores[posicion] ?? [];
  if (grupo !== 'paso' || primera === undefined) return [];
  const porCiclo = (suyos: number): number => Number(((32 * bytes) / (suyos * ciclosPorSector)).toFixed(3));
  return [
    { x: (desplazamientos[1] ?? 0) / bytes, repeticiones: [porCiclo(primera), ...otras.map(porCiclo)] },
  ];
});
if (primero === undefined) throw new Error('No se ha medido ningún paso');
const medicion: Medicion = {
  id: 'memoria-global-de-gpu/lectura-por-paso',
  huella: fuente,
  pregunta:
    '¿Cuántos bytes útiles saca la GPU de cada ciclo de su memoria si el hilo i lee el elemento paso·i?',
  magnitud: 'Bytes que usan los hilos por cada ciclo de la memoria',
  unidad: 'bytes por ciclo',
  variable: 'Paso entre los elementos de 4 bytes de dos hilos seguidos',
  entorno: lugar,
  series: [{ nombre: versiones.gpu, puntos: [primero, ...resto] }],
  amenazas: [
    'El kernel solo lee. Uno que además escriba reparte el bus entre las dos cosas y sale con menos bytes útiles.',
    'Los datos no caben en la L2 de 32 MiB. Si cupieran, el paso importaría mucho menos.',
    'La tarjeta también dibuja el escritorio, y eso se lleva algo de memoria de vez en cuando.',
    'El reloj de la memoria baja de 8001 a 6001 MHz cuando el portátil se calienta. Los bytes por ciclo no cambian. Los bytes por segundo, sí.',
  ],
};
await guardar(new URL('./medidas.json', import.meta.url), medicion);
process.stdout.write(
  `Guardadas ${lista.length} lecturas en medido.json y la curva por paso en medidas.json. Un sector, ${ciclosPorSector} ciclos.\n`,
);
