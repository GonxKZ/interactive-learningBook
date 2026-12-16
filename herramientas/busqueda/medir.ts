/**
 * Mide el índice de nombres con un libro del tamaño del terminado: cuánto pesa el archivo que descarga el
 * navegador, cuánto se tarda en prepararlo y cuánto cuesta cada pulsación.
 *
 * Las pulsaciones imitan a quien escribe: nombres del propio índice tecleados letra a letra, y algunos con
 * una errata. Antes de medir se calienta el motor con unas consultas, como hará el buscador al cargar.
 *
 * Uso: node --expose-gc herramientas/busqueda/medir.ts [semilla]
 */
import { performance } from 'node:perf_hooks';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { codificarNombrados, decodificarNombrados } from '#aplicacion/busqueda/formato.ts';
import { prepararMotor } from '#aplicacion/busqueda/motor.ts';
import { nombrarLibro } from '#aplicacion/busqueda/nombrados.ts';
import type { Nombrado } from '#aplicacion/busqueda/nombrados.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { libroSintetico } from '../../pruebas/buscador/libro-sintetico.ts';

const semilla = Number(process.argv[2] ?? 2026);
const NOMBRES_TECLEADOS = 150;
const CON_ERRATA = 40;

const kb = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KB`;
const ms = (tiempo: number): string => `${tiempo.toFixed(1)} ms`;
const comprimido = (texto: string): { gzip: number; brotli: number } => {
  const bytes = Buffer.from(texto);
  return {
    gzip: gzipSync(bytes, { level: 9 }).length,
    brotli: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
};
function cronometrar<Resultado>(hacer: () => Resultado): [Resultado, number] {
  const inicio = performance.now();
  const resultado = hacer();
  return [resultado, performance.now() - inicio];
}
const recoger = (): void => {
  if (typeof globalThis.gc === 'function') globalThis.gc();
};

/** Elige al azar, con semilla, sin repetir el generador entre tiradas. */
function elegir<Cosa>(azar: Azar, lista: readonly Cosa[]): [Cosa, Azar] {
  const { valor, azar: siguiente } = tirarEntero(azar, 0, lista.length - 1);
  const elegida = lista[valor];
  if (elegida === undefined) throw new RangeError('La lista está vacía');
  return [elegida, siguiente];
}

/** Intercambia dos letras del medio de la palabra más larga: la errata más corriente. */
function conErrata(texto: string): string {
  const palabras = texto.split(' ');
  const larga = palabras.reduce((mas, palabra) => (palabra.length > mas.length ? palabra : mas), '');
  if (larga.length < 5) return texto;
  const medio = Math.floor(larga.length / 2);
  const cambiada = `${larga.slice(0, medio - 1)}${larga.charAt(medio)}${larga.charAt(medio - 1)}${larga.slice(medio + 1)}`;
  return palabras.map((palabra) => (palabra === larga ? cambiada : palabra)).join(' ');
}

function textosQueSeTeclean(nombrados: readonly Nombrado[]): readonly string[] {
  let azar = crearAzar(semilla);
  const textos: string[] = [];
  for (let vez = 0; vez < NOMBRES_TECLEADOS + CON_ERRATA; vez += 1) {
    const [nombrado, siguiente] = elegir(azar, nombrados);
    azar = siguiente;
    const [texto, otro] = elegir(azar, [nombrado.titulo, nombrado.titulo, ...nombrado.alias]);
    azar = otro;
    textos.push(vez < NOMBRES_TECLEADOS ? texto : conErrata(texto));
  }
  return textos;
}

const { libro, escenas } = libroSintetico(undefined, semilla);
const [nombrados, alNombrar] = cronometrar(() => nombrarLibro(libro, escenas));
const [archivo, alEscribir] = cronometrar(() => codificarNombrados(nombrados));
const { gzip, brotli } = comprimido(archivo);

console.log(`Libro sintético del tamaño del terminado (semilla ${semilla})`);
console.log(`  cosas con nombre: ${nombrados.length}`);
console.log(`  al construir el sitio: nombrar ${ms(alNombrar)}, escribir el índice ${ms(alEscribir)}`);
console.log(
  `  índice: ${kb(Buffer.byteLength(archivo))} sin comprimir, ${kb(gzip)} gzip, ${kb(brotli)} brotli`,
);

const porClase = new Map<string, Nombrado[]>();
for (const nombrado of nombrados) {
  const clase = claseDe(nombrado.elemento);
  porClase.set(clase, [...(porClase.get(clase) ?? []), nombrado]);
}
const pesos = [...porClase].map(([clase, suyos]) => {
  const sinReferencias = suyos.map((suyo) => ({ ...suyo, explica: [] }));
  return [clase, suyos.length, comprimido(codificarNombrados(sinReferencias)).gzip] as const;
});
console.log('  lo que más pesa (gzip de cada clase por separado):');
for (const [clase, cuantos, bytes] of pesos.sort((una, otra) => otra[2] - una[2]).slice(0, 6)) {
  console.log(`    ${clase.padEnd(12)} ${String(cuantos).padStart(6)} · ${kb(bytes)}`);
}

// Lo que hará el navegador: leer el archivo, preparar el motor y contestar.
const textos = textosQueSeTeclean(nombrados);
recoger();
const memoriaAntes = process.memoryUsage().heapUsed;
const [leidos, alLeer] = cronometrar(() => decodificarNombrados(archivo));
const [motor, alPreparar] = cronometrar(() => prepararMotor(leidos));
recoger();
const memoria = process.memoryUsage().heapUsed - memoriaAntes;
console.log(`  en el navegador: leer ${ms(alLeer)}, preparar ${ms(alPreparar)}, memoria ${kb(memoria)}`);

for (const texto of textos.slice(0, 30)) motor.buscar({ texto, clases: [], maximo: 50 });
const tiempos: (readonly [number, string])[] = [];
for (const texto of textos) {
  for (let largo = 1; largo <= texto.length; largo += 1) {
    const escrito = texto.slice(0, largo);
    const [, tiempo] = cronometrar(() => motor.buscar({ texto: escrito, clases: [], maximo: 50 }));
    tiempos.push([tiempo, escrito]);
  }
}
tiempos.sort((uno, otro) => uno[0] - otro[0]);
const percentil = (parte: number): string =>
  ms(tiempos[Math.min(tiempos.length - 1, Math.floor(parte * tiempos.length))]?.[0] ?? 0);
console.log(
  `  pulsaciones: ${tiempos.length} · mediana ${percentil(0.5)} · p95 ${percentil(0.95)} · p99 ${percentil(0.99)} · máximo ${percentil(1)}`,
);
console.log(
  `  las más lentas: ${tiempos
    .slice(-5)
    .map(([tiempo, escrito]) => `«${escrito}» ${ms(tiempo)}`)
    .join(' · ')}`,
);
