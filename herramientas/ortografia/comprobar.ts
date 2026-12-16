/**
 * Comprueba la ortografía corregida del grafo (datos/ortografia/grafo.es.json).
 *
 *   node herramientas/ortografia/comprobar.ts           comprueba y avisa de lo que todavía parece mal
 *   node herramientas/ortografia/comprobar.ts --sellar  además reescribe datos/ortografia/sello.json
 *
 * Con la biblioteca en disco compara cada corrección con su texto original. Sin ella solo puede
 * comprobar la forma del archivo y que las correcciones sigan siendo las que se sellaron.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { cargar, CORRECCIONES, RAIZ, SELLO } from './archivos.ts';
import { revisar } from './revision.ts';

const { values } = parseArgs({ options: { sellar: { type: 'boolean', default: false } } });

const { entrada, biblioteca } = cargar(process.env['BIBLIOTECA_RAIZ']);
const { defectos, defectosDelSello, avisos, selloNuevo } = revisar(entrada);
const { correcciones, original } = entrada;

console.log(
  original === null
    ? 'Sin la biblioteca en disco: se comprueban la forma del archivo y el sello.'
    : 'Con la biblioteca en disco: cada corrección se compara con su texto original.',
);

let fallos = defectos.length;
for (const defecto of defectos) console.error(`✗ ${defecto}`);

if (values.sellar) {
  if (selloNuevo === null) {
    fallos += 1;
    console.error(
      biblioteca === null
        ? '✗ Para sellar hace falta la biblioteca (o BIBLIOTECA_RAIZ apuntando a ella).'
        : '✗ No se sella mientras haya defectos.',
    );
  } else {
    writeFileSync(path.join(RAIZ, SELLO), `${JSON.stringify(selloNuevo, null, 2)}\n`);
    console.log(`✓ Sello escrito en ${SELLO}.`);
  }
} else {
  fallos += defectosDelSello.length;
  for (const defecto of defectosDelSello) console.error(`✗ ${defecto}`);
}

if (avisos.length > 0) {
  console.log(`\n${String(avisos.length)} avisos. No hacen fallar nada, pero conviene mirarlos uno a uno:`);
  for (const aviso of avisos) console.log(`  · ${aviso}`);
}

if (fallos > 0) {
  console.error(`\n${String(fallos)} defecto(s) en ${CORRECCIONES}.`);
  process.exitCode = 1;
} else if (original === null) {
  console.log(
    `✓ ${String(contar(correcciones))} textos corregidos, en ${String(correcciones.size)} elementos. ` +
      'Coinciden con el sello, que se tomó comparándolos con el grafo original.',
  );
} else {
  console.log(
    `✓ ${String(contar(correcciones))} textos corregidos de los ${String(contar(original.grafo.textos))} del grafo, ` +
      `en ${String(correcciones.size)} elementos. Todos respetan el original: solo cambian tildes y signos de apertura.`,
  );
}

function contar(textos: ReadonlyMap<string, ReadonlyMap<string, string>>): number {
  return [...textos.values()].reduce((suma, campos) => suma + campos.size, 0);
}
