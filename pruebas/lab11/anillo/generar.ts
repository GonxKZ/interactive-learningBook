/**
 * Pregunta a libmemcached a qué servidor manda cada foto en 3000 repartos al azar, mide 15 500 círculos y
 * guarda el resumen en `resultados.json`. La prueba `contraste.prueba.ts` compara el motor con él.
 *
 *   nice -n 10 node pruebas/lab11/anillo/generar.ts [carpeta con usr/include y usr/lib]
 *
 * Hacen falta gcc y las cabeceras de libmemcached. En Ubuntu se pueden tener sin instalar nada:
 *
 *   apt-get download libmemcached-dev libmemcached11t64 libhashkit-dev libhashkit2t64 libsasl2-dev
 *   for paquete in *.deb; do dpkg-deb -x "$paquete" raiz; done
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASOS, CASOS_POR_HUELLA, PUNTOS, SEMILLA, casos, huellas, respuestaDelModelo } from './casos.ts';
import { medir } from './estadistica.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const LIBRERIAS = 'usr/lib/x86_64-linux-gnu';

function preguntarALibmemcached(raiz: string): {
  readonly version: string;
  readonly respuestas: readonly string[];
} {
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-anillo-'));
  try {
    const programa = join(temporal, 'referencia');
    const bibliotecas = join(raiz, LIBRERIAS);
    execFileSync('gcc', [
      '-O2',
      `-I${join(raiz, 'usr/include')}`,
      join(CARPETA, 'referencia.c'),
      `-L${bibliotecas}`,
      `-Wl,-rpath,${bibliotecas}`,
      '-lmemcached',
      '-lhashkit',
      '-o',
      programa,
    ]);
    const entrada = casos()
      .map(({ reparto, servidores, primera, cuantas }) =>
        [reparto === 'circulo' ? 'anillo' : 'resto', primera, cuantas, ...servidores].join(' '),
      )
      .join('\n');
    const salida = execFileSync(programa, { input: `${entrada}\n`, encoding: 'utf8', maxBuffer: 2 ** 28 });
    const [version = '', ...respuestas] = salida.trimEnd().split('\n');
    return { version, respuestas };
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

const { version, respuestas } = preguntarALibmemcached(process.argv[2] ?? '/');
if (respuestas.length !== CASOS) throw new Error(`libmemcached ha contestado ${respuestas.length} casos`);
const distintos = casos().flatMap((caso, orden) =>
  respuestaDelModelo(caso) === respuestas[orden] ? [] : [orden],
);

const circulos = 5000;
const medidas = [
  medir(5, 1, circulos, SEMILLA),
  medir(5, 10, circulos, SEMILLA + 1),
  medir(5, 100, 500, SEMILLA + 2),
  medir(20, 1, circulos, SEMILLA + 3),
];

const resultado = {
  herramienta: `libmemcached ${version}`,
  semilla: SEMILLA,
  casos: CASOS,
  puntosPorServidor: PUNTOS,
  casosPorHuella: CASOS_POR_HUELLA,
  casosDistintos: distintos,
  huellas: huellas(respuestas),
  medidas,
};
writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`);
process.stdout.write(
  `libmemcached ${version}: ${CASOS} repartos, ${distintos.length} distintos del modelo\n${medidas
    .map(
      (m) =>
        `${m.servidores} servidores × ${m.puntos}: parte ${m.parte.media.toFixed(4)} ± ${m.parte.desviacion.toFixed(4)}, mayor ${m.mayor.media.toFixed(4)} (error ${m.mayor.error.toFixed(4)}), mueven ${m.muevenCirculo.media.toFixed(4)} y ${m.muevenResto.media.toFixed(4)}, de viejo a viejo ${m.deViejoAViejo}`,
    )
    .join('\n')}\n`,
);
