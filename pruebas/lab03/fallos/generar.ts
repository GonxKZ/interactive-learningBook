/**
 * Hace una tanda del contraste de la mesa de fallos y la guarda en `resultados.json`, con un resumen y una
 * muestra. Las tandas de otras semillas se quedan, y la de la misma semilla se sustituye.
 *
 *   node pruebas/lab03/fallos/generar.ts <semilla> [secuencias, 1000 por omisión] [carpeta en un disco de verdad]
 *
 * Compila `linux.c`, que hace operaciones de memoria al azar y apunta lo que contesta Linux, y compara cada una
 * con el motor.
 *
 * Si una secuencia no coincide, se repite tres veces y se guarda en `dudosas` qué dijo cada uno. Un error del motor
 * sale siempre. Lo que no se repite es de la máquina, y la prueba solo lo perdona si tiene una de las tres formas de
 * `ruido.ts`.
 *
 * Las copias las cuenta el motor. Linux no dice cuándo copia una página, y desde fuera no se distingue si el último
 * que la usa se queda con la original o se lleva otra copia.
 *
 * La carpeta no puede estar en `/tmp` si es de memoria, porque ahí no hay fallos mayores.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { release } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { comparar, crearLector, type Comparada, type Distinta } from './comparar.ts';
import { leerTandas, RESULTADOS, type Tanda } from './resultados.ts';
import { claseDeRuido } from './ruido.ts';

const AQUI = import.meta.dirname;
const OPERACIONES = 40;
const SECUENCIAS_EN_LA_MUESTRA = 12;
const REPETICIONES = 3;

const semilla = Number(process.argv[2]);
const secuencias = Number(process.argv[3] ?? '1000');
if (!Number.isSafeInteger(semilla) || !(secuencias > 0)) throw new Error('Falta la semilla de la tanda');
const carpeta = mkdtempSync(join(process.argv[4] ?? '/var/tmp', 'fallos-'));
const resumen = {
  secuencias: 0,
  operaciones: 0,
  menores: 0,
  mayores: 0,
  copias: 0,
  senales: 0,
  cortadas: 0,
};
const muestra: string[] = [];
const programa = join(carpeta, 'linux');

/** Hace en Linux las secuencias a partir de `primera`, y pasa cada una por la mesa. */
async function correr(
  primera: number,
  cuantas: number,
  alComparar: (comparada: Comparada, numero: number, secuencia: readonly string[]) => void,
): Promise<void> {
  let numero = primera;
  const leer = crearLector((secuencia) => {
    alComparar(comparar(secuencia), numero, secuencia);
    numero += 1;
  });
  const argumentos = [semilla, primera, cuantas, OPERACIONES].map(String);
  const proceso = spawn(programa, [...argumentos, join(carpeta, 'archivo')], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const salida = new Promise<number | null>((listo) => proceso.on('close', listo));
  for await (const linea of createInterface({ input: proceso.stdout })) leer(linea);
  leer('S');
  const codigo = await salida;
  if (codigo !== 0 || numero !== primera + cuantas) {
    throw new Error(`linux.c ha terminado mal (${String(codigo)})`);
  }
}

function sumar({ operaciones, menores, mayores, copias, senales, cortada }: Comparada): void {
  resumen.secuencias += 1;
  resumen.operaciones += operaciones;
  resumen.menores += menores;
  resumen.mayores += mayores;
  resumen.copias += copias;
  resumen.senales += senales;
  resumen.cortadas += cortada ? 1 : 0;
}

try {
  execFileSync('gcc', ['-O2', '-Wall', '-Wextra', '-Werror', '-o', programa, join(AQUI, 'linux.c')]);
  const porRepetir: { readonly numero: number; readonly distinta: Distinta }[] = [];
  await correr(0, secuencias, (comparada, numero, secuencia) => {
    if (comparada.distinta !== null) porRepetir.push({ numero, distinta: comparada.distinta });
    else {
      sumar(comparada);
      if (muestra.length < SECUENCIAS_EN_LA_MUESTRA) muestra.push(secuencia.join('|'));
    }
    if ((numero + 1) % 250 === 0) {
      process.stderr.write(`${numero + 1} secuencias, ${porRepetir.length} por repetir\n`);
    }
  });
  const dudosas: Tanda['dudosas'][number][] = [];
  for (const { numero, distinta } of porRepetir) {
    const repetidas: Comparada[] = [];
    for (let vez = 0; vez < REPETICIONES; vez += 1) {
      await correr(numero, 1, (otra) => repetidas.push(otra));
    }
    repetidas.slice(-1).forEach(sumar);
    const otraVez = repetidas.filter((una) => una.distinta !== null).length;
    dudosas.push({ secuencia: numero, ...distinta, otraVez });
    const clase = claseDeRuido(distinta.linux, distinta.mesa) ?? 'no es ruido conocido';
    process.stdout.write(
      `Secuencia ${numero}, operación ${distinta.operacion}, «${distinta.orden}»: ${clase}. Otra vez, ${otraVez} de ${REPETICIONES}\n    Linux ${distinta.linux}\n    mesa  ${distinta.mesa}\n`,
    );
  }
  process.stdout.write(`${JSON.stringify(resumen)}\n`);
  const tanda = {
    semilla,
    fecha: new Date().toISOString().slice(0, 10),
    linux: release(),
    compilador: execFileSync('gcc', ['-dumpfullversion'], { encoding: 'utf8' }).trim(),
    resumen,
    dudosas,
    muestra,
  };
  const otras = leerTandas().filter((una) => una.semilla !== semilla);
  const todas = [...otras, tanda].toSorted((una, otra) => una.semilla - otra.semilla);
  writeFileSync(RESULTADOS, `${JSON.stringify(todas, null, 2)}\n`);
} finally {
  rmSync(carpeta, { recursive: true });
}
