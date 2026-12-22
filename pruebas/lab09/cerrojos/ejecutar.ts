/**
 * Compila los algoritmos de la mesa con GCC, los ejecuta en esta máquina y mira si pasa lo que la mesa dice:
 *
 *   node pruebas/lab09/cerrojos/ejecutar.ts --vueltas 1000000
 *
 * - Donde la mesa dice que no pueden entrar dos, no entran dos en ninguna de las vueltas. Donde dice que sí,
 *   se insiste hasta verlo: un hilo ve dentro a otro, o falta una suma en la cuenta que protegía el cerrojo.
 * - Donde dice que nadie se queda esperando para siempre, el programa acaba. Donde dice que sí, se insiste
 *   hasta que se quede parado.
 * - ThreadSanitizer no puede avisar de una carrera en los que funcionan con las reglas de C++.
 *
 * Deja el resumen en `resultados/ejecuciones.json`, y lo guarda con cada algoritmo que acaba. Con
 * `--desde 11` respeta los once primeros que haya guardados y sigue por el siguiente.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import {
  CATALOGO,
  filosofos,
  giratorio,
  mcs,
  panaderia,
  promesaDe,
} from '#dominio/laboratorios/lab09/cerrojos/algoritmos.ts';
import { esDeUnoEnUno, type Algoritmo } from '#dominio/laboratorios/lab09/cerrojos/programa.ts';
import { generar } from './generar.ts';

const { values } = parseArgs({
  options: {
    vueltas: { type: 'string', default: '1000000' },
    intentos: { type: 'string', default: '20' },
    desde: { type: 'string', default: '0' },
  },
});
const VUELTAS = Number(values.vueltas);
const INTENTOS = Number(values.intentos);
const DESDE = Number(values.desde);
const RESULTADOS = new URL('resultados/ejecuciones.json', import.meta.url);
const VUELTAS_CON_TSAN = 3000;
/** Cada programa lleva las mismas funciones y una etiqueta por línea, y casi ninguno las usa todas. */
const OPCIONES = ['-std=c++20', '-Wall', '-Wextra', '-Wno-unused-label', '-Wno-unused-function', '-pthread'];

const salidaDelPrograma = z.object({
  atasco: z.boolean(),
  entradas: z.number(),
  choques: z.number(),
  perdidas: z.number(),
});

const guardados = z.object({ algoritmos: z.array(z.unknown()) });

/**
 * Los que hay que empezar juntos en cada vuelta: aquellos en los que cada hilo hace un papel distinto, y los
 * que dejan entrar a dos. Si en estos cada hilo va a su aire, casi nunca coinciden y no se ve.
 */
const aLaPar = (algoritmo: Algoritmo): boolean =>
  !algoritmo.hilos.flat().some(({ tipo }) => tipo === 'dentro') || !promesaDe(algoritmo, 'x86').exclusion;

const carpeta = mkdtempSync(join(tmpdir(), 'cerrojos-'));
try {
  const programas = [
    ...CATALOGO,
    giratorio(4),
    panaderia(3),
    mcs(4),
    filosofos(5, false),
    filosofos(5, true),
  ];
  const resultados: unknown[] =
    DESDE === 0
      ? []
      : guardados.parse(JSON.parse(readFileSync(RESULTADOS, 'utf8'))).algoritmos.slice(0, DESDE);
  for (const [numero, algoritmo] of programas.entries()) {
    if (numero < DESDE) continue;
    const fuente = join(carpeta, `${numero}.cpp`);
    writeFileSync(fuente, generar(algoritmo, aLaPar(algoritmo)));
    const compilar = (nombre: string, opciones: readonly string[]): string => {
      const binario = join(carpeta, `${numero}-${nombre}`);
      execFileSync('g++', [...OPCIONES, ...opciones, fuente, '-o', binario]);
      return binario;
    };
    const nativo = compilar('nativo', ['-O2']);
    const { exclusion, avance } = promesaDe(algoritmo, 'x86');
    const cumpleSiempre = exclusion && avance;
    const total = { vueltas: 0, choques: 0, atascos: 0, perdidas: 0 };
    for (let intento = 0; intento < (cumpleSiempre ? 1 : INTENTOS); intento += 1) {
      const { stdout } = spawnSync(nativo, [String(VUELTAS)], { encoding: 'utf8', timeout: 240_000 });
      const { atasco, choques, perdidas } = salidaDelPrograma.parse(JSON.parse(stdout));
      total.vueltas += VUELTAS;
      total.choques += choques;
      total.perdidas += perdidas;
      total.atascos += Number(atasco);
      if ((exclusion || total.choques + total.perdidas > 0) && (avance || total.atascos > 0)) break;
    }
    // ThreadSanitizer no puede seguir los que se paran: solo se le dan los que acaban.
    const conTsan = avance
      ? spawnSync(compilar('tsan', ['-O1', '-g', '-fsanitize=thread']), [String(VUELTAS_CON_TSAN)], {
          encoding: 'utf8',
          timeout: 240_000,
        }).stderr.includes('data race')
      : null;
    const linea = {
      nombre: algoritmo.nombre,
      hilos: algoritmo.hilos.length,
      deUnoEnUno: esDeUnoEnUno(algoritmo),
      promete: { exclusion, avance },
      ...total,
      avisaThreadSanitizer: conTsan,
    };
    process.stdout.write(`${JSON.stringify(linea)}\n`);
    resultados.push(linea);
    const resumen = {
      compilador: execFileSync('g++', ['--version'], { encoding: 'utf8' }).split('\n')[0],
      procesador: cpus()[0]?.model.trim(),
      vueltasPorHilo: VUELTAS,
      intentosComoMucho: INTENTOS,
      vueltasConThreadSanitizer: VUELTAS_CON_TSAN,
      algoritmos: resultados,
    };
    writeFileSync(RESULTADOS, `${JSON.stringify(resumen, null, 2)}\n`);
  }
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}
