/**
 * Mide con el motor de la mesa siete colas de las que se sabe la respuesta exacta, repite con 500 semillas lo
 * que enseña cada escena y guarda el resumen en `resultados.json`. La prueba `contraste.prueba.ts` lo
 * comprueba, y repite una versión corta.
 *
 *   nice -n 10 node pruebas/lab11/fallos/generar.ts
 *   pnpm exec prettier --write pruebas/lab11/fallos/resultados.json
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLAS, SEMILLA, exacto, medirCola } from './colas.ts';
import { LECCIONES, hacerBalance } from './lecciones.ts';

const TAMANO = { repeticiones: 100, calentar: 4000, medir: 20_000 };

const colas = COLAS.map((cola) => {
  const medida = medirCola(cola, TAMANO);
  const teoria = exacto(cola);
  process.stdout.write(
    `${cola.nombre}: dentro ${medida.dentro.media.toFixed(3)} ± ${medida.dentro.error.toFixed(3)}, exacto ${teoria.dentro.toFixed(3)}; ` +
      `fuera ${medida.rechazados.media.toFixed(4)} ± ${medida.rechazados.error.toFixed(4)}, exacto ${teoria.rechazados.toFixed(4)}\n`,
  );
  return { nombre: cola.nombre, exacto: teoria, medido: medida };
});

const SEMILLAS = 500;
const lecciones = LECCIONES.map((leccion) => {
  const balance = hacerBalance(leccion, SEMILLAS);
  process.stdout.write(
    `${balance.escena}: ${balance.dice}. Sí ${balance.seCumple} %, igual ${balance.empatan} %, al revés ${balance.alReves} %; medias ${balance.medias.join(' y ')}\n`,
  );
  return balance;
});

const CARPETA = dirname(fileURLToPath(import.meta.url));
const resultado = {
  herramienta: `teoría de colas, con Node ${process.versions.node}`,
  semilla: SEMILLA,
  ...TAMANO,
  colas,
  semillasPorLeccion: SEMILLAS,
  lecciones,
};
writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`);
