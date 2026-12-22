/**
 * `pnpm ortografia`: compara cada texto corregido del grafo (datos/ortografia/grafo.es.json) con su
 * original, que está en la instantánea, y avisa de lo que todavía parece mal escrito.
 */
import { cargar, CORRECCIONES } from './archivos.ts';
import { type Entrada, revisar } from './revision.ts';

let entrada: Entrada;
try {
  entrada = await cargar(process.cwd());
} catch (error) {
  // Un archivo que falta o que está mal escrito: basta con decir cuál, sin la traza.
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
const { defectos, avisos } = revisar(entrada);
const { correcciones, grafo } = entrada;

for (const defecto of defectos) console.error(`✗ ${defecto}`);

if (avisos.length > 0) {
  console.log(`\n${String(avisos.length)} avisos. No hacen fallar nada, pero conviene mirarlos uno a uno:`);
  for (const aviso of avisos) console.log(`  · ${aviso}`);
}

if (defectos.length > 0) {
  console.error(`\n${String(defectos.length)} defecto(s) en ${CORRECCIONES}.`);
  process.exitCode = 1;
} else {
  console.log(
    `✓ ${String(contar(correcciones))} textos corregidos de los ${String(contar(grafo.textos))} del grafo, ` +
      `en ${String(correcciones.size)} elementos. Todos respetan el original: solo ponen tildes, eñes y diéresis.`,
  );
}

function contar(textos: ReadonlyMap<string, ReadonlyMap<string, string>>): number {
  return [...textos.values()].reduce((suma, campos) => suma + campos.size, 0);
}
