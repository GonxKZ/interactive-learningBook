/**
 * Mide con el motor de la mesa siete colas de las que se sabe la respuesta exacta y guarda el resumen en
 * `resultados.json`. La prueba `contraste.prueba.ts` lo comprueba, y repite una versión corta.
 *
 *   nice -n 10 node pruebas/lab11/fallos/generar.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLAS, SEMILLA, exacto, medirCola } from './colas.ts';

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

const CARPETA = dirname(fileURLToPath(import.meta.url));
const resultado = {
  herramienta: `teoría de colas, con Node ${process.versions.node}`,
  semilla: SEMILLA,
  ...TAMANO,
  colas,
};
writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`);
