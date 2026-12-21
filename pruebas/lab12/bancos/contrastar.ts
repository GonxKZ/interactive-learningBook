/**
 * Contraste de la mesa de los bancos con la GPU de la máquina.
 *
 *   node pruebas/lab12/bancos/contrastar.ts             mide y guarda medido.json y medidas.json
 *   node pruebas/lab12/bancos/contrastar.ts --azar 500  con menos patrones al azar
 *
 * Mide cuántos ciclos tarda una carga de memoria compartida de un warp con cada patrón de `casos.ts`.
 * `contraste.prueba.ts` compara después cada medida con las pasadas del modelo sin necesitar la GPU.
 */
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { format, resolveConfig } from 'prettier';
import type { Medicion } from '#dominio/evidencia/evidencia.ts';
import { compilar, ejecutar, entorno, herramientas, huella } from '../comun/gpu.ts';
import { AL_AZAR, SEMILLA, casos, huellaDeLosCasos } from './casos.ts';

const FUENTE = new URL('./bancos.cu', import.meta.url);
const OPCIONES = ['-O3', '-arch=sm_89', '-std=c++17'];
const AISLAMIENTO =
  'flock sobre el cerrojo de la GPU y nice -n 10; un bloque de 16 warps por SM, 1024 cargas por warp, mediana de los 36 SM';

const { values } = parseArgs({ options: { azar: { type: 'string', default: String(AL_AZAR) } } });
const alAzar = Number(values.azar);

/** Guarda en JSON con el formato del repositorio, para que volver a medir no cambie más que los datos. */
const guardar = async (nombre: string, datos: unknown): Promise<void> => {
  const destino = new URL(nombre, import.meta.url);
  const configuracion = (await resolveConfig(destino)) ?? {};
  writeFileSync(destino, await format(JSON.stringify(datos), { ...configuracion, parser: 'json' }));
};

const lista = casos(alAzar);
const versiones = herramientas();
process.stdout.write(`Midiendo ${lista.length} patrones en ${versiones.gpu}…\n`);
const binario = compilar(FUENTE, OPCIONES);
const salida = ejecutar(
  binario,
  lista.map(({ bytes, elementos }) => `${bytes} ${elementos.join(' ')}\n`).join(''),
);
const lineas = salida.trim().split('\n');
if (lineas.length !== lista.length) {
  throw new Error(`Se esperaban ${lista.length} líneas y han salido ${lineas.length}`);
}

const ciclos = lista.map((caso, posicion): [number, ...number[]] => {
  const [bytes, primera, ...resto] = (lineas[posicion] ?? '').trim().split(/\s+/u).map(Number);
  const repeticiones: [number, ...number[]] | null = primera === undefined ? null : [primera, ...resto];
  if (
    bytes !== caso.bytes ||
    repeticiones === null ||
    repeticiones.some((valor) => !Number.isFinite(valor))
  ) {
    throw new Error(`La línea ${posicion + 1} no corresponde al patrón medido: ${lineas[posicion] ?? ''}`);
  }
  return repeticiones;
});

const fuente = huella(FUENTE);
const medio = entorno(versiones, OPCIONES.join(' '), AISLAMIENTO);
await guardar('./medido.json', {
  programa: 'bancos.cu',
  huella: fuente,
  herramientas: versiones,
  entorno: medio,
  semilla: SEMILLA,
  alAzar,
  huellaDeLosCasos: huellaDeLosCasos(lista),
  ciclos,
});

const [primero, ...resto] = lista.flatMap(({ grupo, elementos }, posicion) => {
  const repeticiones = ciclos[posicion];
  const paso = elementos[1] ?? 0;
  return grupo === 'paso' && paso > 0 && repeticiones !== undefined ? [{ x: paso, repeticiones }] : [];
});
if (primero === undefined) throw new Error('No se ha medido ningún paso');
const medicion: Medicion = {
  id: 'memoria-compartida-de-gpu/bancos-por-paso',
  huella: fuente,
  pregunta:
    '¿Cuántos ciclos tarda la carga de un warp en memoria compartida si el carril k lee la palabra paso·k?',
  magnitud: 'Ciclos por carga de un warp',
  unidad: 'ciclos',
  variable: 'Paso entre las palabras de dos carriles seguidos',
  entorno: medio,
  series: [{ nombre: versiones.gpu, puntos: [primero, ...resto] }],
  amenazas: [
    'Con 16 warps por SM la GPU no atiende más de una carga cada 2 ciclos, así que por debajo de 2 pasadas no se ve la diferencia.',
    'Los ciclos son del reloj del SM, que cambia de frecuencia con la carga y la temperatura: se cuentan ciclos, no nanosegundos.',
  ],
};
await guardar('./medidas.json', medicion);
process.stdout.write(
  `Guardados ${lista.length} patrones en medido.json y la curva por paso en medidas.json.\n`,
);
