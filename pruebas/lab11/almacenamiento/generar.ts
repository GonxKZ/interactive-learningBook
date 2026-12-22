/**
 * Contrasta los motores de `lab11/almacenamiento` con un `Map` en millones de operaciones con cortes de luz,
 * con RocksDB y con las fórmulas publicadas, y guarda el resumen en `resultados.json`. La prueba
 * `contraste.prueba.ts` compara el motor con lo que haya quedado escrito.
 *
 *   node pruebas/lab11/almacenamiento/generar.ts [carpeta con usr/include y usr/lib]
 *
 * Hacen falta g++ y las cabeceras de RocksDB. En Ubuntu se pueden tener sin instalar nada:
 *
 *   apt-get download librocksdb-dev
 *   dpkg-deb -x librocksdb-dev_*.deb raiz
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGLAS } from '#dominio/laboratorios/lab11/almacenamiento/comun.ts';
import { medirComoRocksdb } from './como-rocksdb.ts';
import {
  COMPARADAS,
  ESCRITURAS,
  POR_MEMTABLE,
  REPETIDAS,
  alAzar,
  barajadas,
  formaDe,
  fusionPorTandas,
  medirFiltro,
  medirLsm,
  ocupacion,
  ocupacionMedia,
} from './medidas.ts';
import { MOTORES, SEMILLA, recorrer } from './modelo.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const LIBRERIAS = 'usr/lib/x86_64-linux-gnu';

function compilar(raiz: string, programa: string): void {
  execFileSync('g++', [
    '-std=c++20',
    '-O1',
    '-isystem',
    join(raiz, 'usr/include'),
    join(CARPETA, 'referencia.cc'),
    join(raiz, LIBRERIAS, 'librocksdb.a'),
    // Las que necesita RocksDB, por su nombre completo: así no hacen falta sus paquetes de desarrollo.
    ...['snappy.so.1', 'lz4.so.1', 'zstd.so.1', 'bz2.so.1.0', 'z.so.1', 'tbb.so.12', 'uring.so.2'].map(
      (libreria) => `-l:lib${libreria}`,
    ),
    '-lpthread',
    '-ldl',
    '-o',
    programa,
  ]);
}

function preguntarARocksdb(raiz: string): readonly unknown[] {
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-almacen-'));
  try {
    const programa = join(temporal, 'referencia');
    compilar(raiz, programa);
    return COMPARADAS.map((razon) => {
      const claves = alAzar(ESCRITURAS, REPETIDAS, SEMILLA + razon);
      const entrada = [`${POR_MEMTABLE} 4 ${razon} 984`, ...claves].join('\n');
      const suya: unknown = JSON.parse(execFileSync(programa, { input: `${entrada}\n`, encoding: 'utf8' }));
      return {
        razon,
        suya,
        modelo: medirLsm(claves, formaDe('niveles', razon, POR_MEMTABLE)),
        conSuCorte: medirComoRocksdb(claves, razon),
      };
    });
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

const rocksdb = preguntarARocksdb(process.argv[2] ?? '/');

const HISTORIAS = 400;
const OPERACIONES = 2500;
const conCortes = MOTORES.map((motor) => {
  let [operaciones, cortes, aMedias] = [0, 0, 0];
  const fallos: string[] = [];
  for (let cual = 0; cual < HISTORIAS; cual += 1) {
    const una = recorrer(motor, SEMILLA + cual, OPERACIONES, cual % 2 === 0 ? 40 : 300);
    operaciones += una.operaciones;
    cortes += una.cortes;
    aMedias += una.aMedias;
    if (una.fallo !== null) fallos.push(`historia ${cual}: ${una.fallo}`);
  }
  return { motor, operaciones, cortes, aMedias, fallos };
});

const sinRegla = REGLAS.map((regla) => {
  for (let cual = 0; cual < 400; cual += 1) {
    for (const motor of MOTORES) {
      const { fallo } = recorrer(motor, SEMILLA + cual, 300, 40, [regla]);
      if (fallo !== null) return { regla, motor, historia: cual, fallo };
    }
  }
  return { regla, motor: null, historia: null, fallo: null };
});

const unicas = barajadas(ESCRITURAS, SEMILLA);
const tandas = COMPARADAS.map((razon) => ({
  razon,
  modelo: medirLsm(unicas, formaDe('tamanos', razon, 64)),
  exacta: fusionPorTandas(ESCRITURAS / 64, razon),
}));
const actualizando = COMPARADAS.map((razon) => {
  const claves = alAzar(ESCRITURAS, REPETIDAS, SEMILLA + razon);
  return { razon, tandas: medirLsm(claves, formaDe('tamanos', razon, POR_MEMTABLE)) };
});

const hojas = [4, 10, 40].map((porHoja) => ({
  porHoja,
  alAzar: ocupacionMedia(porHoja),
  enOrden: ocupacion(
    Array.from({ length: porHoja * 100 }, (_, orden) => orden + 1),
    porHoja,
  ),
}));
const filtros = [2, 5, 10, 16].map((bits) => medirFiltro(bits, 200_000));

writeFileSync(
  join(CARPETA, 'resultados.json'),
  `${JSON.stringify({ semilla: SEMILLA, conCortes, sinRegla, rocksdb, tandas, actualizando, hojas, filtros }, null, 2)}\n`,
);
process.stdout.write(
  `${conCortes
    .map(
      ({ motor, operaciones, cortes, aMedias, fallos }) =>
        `${motor}: ${operaciones} operaciones, ${cortes} cortes, ${aMedias} páginas rotas, ${fallos.length} fallos`,
    )
    .join('\n')}\n${JSON.stringify({ sinRegla, rocksdb, tandas, actualizando, hojas, filtros })}\n`,
);
