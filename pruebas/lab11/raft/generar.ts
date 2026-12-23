/**
 * Le cuenta a libraft 4000 historias de Raft y guarda en `resultados.json` cómo queda cada servidor. Después
 * explora cientos de miles de historias con todas las reglas y sin cada una de ellas, y mide cuánto se tarda
 * en elegir otro líder. La prueba `contraste.prueba.ts` compara el motor con lo que haya quedado escrito.
 *
 *   node pruebas/lab11/raft/generar.ts [carpeta con usr/include y usr/lib]
 *
 * Hacen falta gcc y las cabeceras de libraft. En Ubuntu se pueden tener sin instalar nada:
 *
 *   apt-get download libraft-dev libraft0
 *   for paquete in *.deb; do dpkg-deb -x "$paquete" raiz; done
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGLAS } from '#dominio/laboratorios/lab11/raft/reglas.ts';
import type { Regla } from '#dominio/laboratorios/lab11/raft/reglas.ts';
import { HISTORIAS, HISTORIAS_POR_HUELLA, PASOS, SEMILLA, contar, huella } from './casos.ts';
import { FIGURA_16, INTENTOS, VIAJES, medirElecciones } from './elecciones.ts';
import { explorar } from './explorar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const LIBRERIAS = 'usr/lib/x86_64-linux-gnu';

function preguntarALibraft(raiz: string, entrada: readonly string[]): readonly [string, ...string[]] {
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-raft-'));
  try {
    const programa = join(temporal, 'referencia');
    const bibliotecas = join(raiz, LIBRERIAS);
    execFileSync('gcc', [
      '-O2',
      `-I${join(raiz, 'usr/include')}`,
      join(CARPETA, 'referencia.c'),
      `-L${bibliotecas}`,
      `-Wl,-rpath,${bibliotecas}`,
      '-lraft',
      '-o',
      programa,
    ]);
    const salida = execFileSync(programa, {
      input: `${entrada.join('\n')}\n`,
      encoding: 'utf8',
      maxBuffer: 2 ** 29,
    });
    const [version = '', ...lineas] = salida.trimEnd().split('\n');
    return [version, ...lineas];
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

const contadas = Array.from({ length: HISTORIAS }, (_, cual) => contar(cual));
const [version, ...respuestas] = preguntarALibraft(
  process.argv[2] ?? '/',
  contadas.flatMap(({ entrada }) => entrada),
);
let desde = 0;
const suyas = contadas.map(({ entrada }) => {
  const trozo = respuestas.slice(desde, desde + entrada.length);
  desde += entrada.length;
  return trozo;
});
if (desde !== respuestas.length)
  throw new Error(`libraft ha contestado ${respuestas.length} líneas de ${desde}`);
const distintas = contadas.flatMap(({ salida }, cual) =>
  salida.join('\n') === suyas[cual]?.join('\n') ? [] : [cual],
);
const huellas = Array.from({ length: HISTORIAS / HISTORIAS_POR_HUELLA }, (_, tanda) =>
  huella(suyas.slice(tanda * HISTORIAS_POR_HUELLA, (tanda + 1) * HISTORIAS_POR_HUELLA).flat()),
);

const conTodas = explorar([], 200_000, SEMILLA);
const sinCada = REGLAS.map((regla: Regla) => ({ regla, ...explorar([regla], 20_000, SEMILLA) }));
const elecciones = {
  corto: FIGURA_16.map((plazo) => medirElecciones(plazo, VIAJES.corto, INTENTOS)),
  largo: FIGURA_16.map((plazo) => medirElecciones(plazo, VIAJES.largo, INTENTOS)),
};

writeFileSync(
  join(CARPETA, 'resultados.json'),
  `${JSON.stringify(
    {
      herramienta: `libraft ${version}`,
      semilla: SEMILLA,
      historias: HISTORIAS,
      pasos: PASOS,
      sucesos: desde - HISTORIAS,
      respuestasSinAbrir: contadas.reduce((suma, { sinAbrir }) => suma + sinAbrir, 0),
      historiasPorHuella: HISTORIAS_POR_HUELLA,
      historiasDistintas: distintas,
      huellas,
      exploracion: { conTodas, sinCada },
      elecciones,
    },
    null,
    2,
  )}\n`,
);
process.stdout.write(
  [
    `libraft ${version}: ${HISTORIAS} historias, ${desde - HISTORIAS} sucesos, ${distintas.length} historias distintas del modelo`,
    `Con todas las reglas: ${conTodas.historias} historias, ${conTodas.estados} estados, ${conTodas.rotas.length} garantías rotas`,
    ...sinCada.map(
      ({ regla, rotas }) =>
        `Sin ${regla}: ${rotas.map(({ nombre, historia }) => `${nombre} (historia ${historia})`).join(', ') || 'nada'}`,
    ),
    ...[...elecciones.corto, ...elecciones.largo].map(
      ({ plazo, viaje, mediana, media, peor, sinLider }) =>
        `Viaje ${viaje.minimo}-${viaje.maximo}, plazo ${plazo.minimo}-${plazo.maximo}: mediana ${mediana}, media ${media}, peor ${peor}, sin líder ${sinLider}`,
    ),
    '',
  ].join('\n'),
);
