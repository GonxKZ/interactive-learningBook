/**
 * Mide el índice de nombres con un libro del tamaño del terminado: cuánto pesa cada parte de las que descarga
 * el navegador, cuánto se tarda en poder buscar con las que han llegado y cuánto cuesta cada pulsación.
 *
 * Las pulsaciones imitan a quien escribe: nombres del propio índice tecleados letra a letra, y algunos con
 * una errata. Antes de medir se calienta el motor con unas consultas, como hará el buscador al cargar.
 *
 * Los tiempos son de procesador, no de reloj: así no cambian porque la máquina esté haciendo otras cosas.
 *
 * Uso: node --expose-gc herramientas/busqueda/medir.ts [semilla]
 */
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { escribirIndice, leerIndice, parteDe } from '#aplicacion/busqueda/formato.ts';
import type { ParteDelIndice } from '#aplicacion/busqueda/formato.ts';
import { crearMotor } from '#aplicacion/busqueda/motor.ts';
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
const pesar = ({ texto, numeros }: ParteDelIndice) => {
  const bytes = Buffer.concat([Buffer.from(texto), numeros]);
  return {
    crudo: bytes.length,
    gzip: gzipSync(bytes, { level: 9 }).length,
    brotli: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
};
function cronometrar<Resultado>(hacer: () => Resultado): [Resultado, number] {
  const inicio = process.threadCpuUsage();
  const resultado = hacer();
  const { user, system } = process.threadCpuUsage(inicio);
  return [resultado, (user + system) / 1000];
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
const [partes, alEscribir] = cronometrar(() => escribirIndice(nombrados));

console.log(`Libro sintético del tamaño del terminado (semilla ${semilla})`);
console.log(`  cosas con nombre: ${nombrados.length}`);
console.log(`  al construir el sitio: nombrar ${ms(alNombrar)}, escribir el índice ${ms(alEscribir)}`);
const total = { crudo: 0, gzip: 0, brotli: 0 };
partes.forEach((parte, cual) => {
  const { crudo, gzip, brotli } = pesar(parte);
  total.crudo += crudo;
  total.gzip += gzip;
  total.brotli += brotli;
  const suyas = nombrados.filter(({ elemento }) => parteDe(claseDe(elemento)) === cual).length;
  console.log(
    `  parte ${cual + 1}: ${suyas} entradas, ${kb(crudo)} sin comprimir, ${kb(gzip)} gzip, ${kb(brotli)} brotli · llevamos ${kb(total.brotli)}`,
  );
});
console.log(`  entero: ${kb(total.crudo)} sin comprimir, ${kb(total.gzip)} gzip, ${kb(total.brotli)} brotli`);

// Lo que hará el navegador, con el motor de JavaScript recién arrancado: leer lo que llega, preparar el
// buscador y contestar. Cada parte que llega se junta con las anteriores y se prepara todo de nuevo.
const textos = textosQueSeTeclean(nombrados);
recoger();
const memoriaAntes = process.memoryUsage().heapUsed;
for (let cuantas = 1; cuantas < partes.length; cuantas += 1) {
  const [, alPreparar] = cronometrar(() => crearMotor(leerIndice(partes.slice(0, cuantas))));
  console.log(`  buscar con ${cuantas} de ${partes.length} partes: listo en ${ms(alPreparar)}`);
}
const [leidos, alLeer] = cronometrar(() => leerIndice(partes));
const [motor, alPreparar] = cronometrar(() => crearMotor(leidos));
recoger();
const { heapUsed, arrayBuffers } = process.memoryUsage();
console.log(
  `  buscar con todo: leer ${ms(alLeer)}, preparar ${ms(alPreparar)}, memoria ${kb(heapUsed - memoriaAntes + arrayBuffers)}`,
);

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
