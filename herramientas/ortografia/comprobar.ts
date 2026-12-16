/**
 * Comprueba la ortografía corregida del grafo (datos/ortografia/grafo.es.json).
 *
 *   node herramientas/ortografia/comprobar.ts           comprueba y avisa de lo que todavía parece mal
 *   node herramientas/ortografia/comprobar.ts --sellar  además reescribe datos/ortografia/sello.json
 *
 * Con la biblioteca en disco compara cada corrección con su texto original. Sin ella solo puede
 * comprobar la forma del archivo y el sello; lo que el sello descubre y lo que no, en sello.ts.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { type Carga, cargar, CORRECCIONES, RAIZ, SELLO } from './archivos.ts';
import { revisar } from './revision.ts';

const { values } = parseArgs({ options: { sellar: { type: 'boolean', default: false } } });

let carga: Carga;
try {
  carga = cargar(process.env['BIBLIOTECA_RAIZ']);
} catch (error) {
  // Un archivo que falta o que está mal escrito: basta con decir cuál, sin la traza.
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
const { entrada, biblioteca } = carga;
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
      'Coinciden con el sello.',
  );
  console.log(
    '  Sin la biblioteca no se comparan con el grafo original. El sello descubre un carácter cambiado ' +
      'por descuido, pero no que se ponga o se quite una tilde, una eñe o una diéresis, ni un cambio hecho ' +
      'a propósito con el sello rehecho. Antes de fusionar, repite la comprobación con la biblioteca en disco.',
  );
} else {
  console.log(
    `✓ ${String(contar(correcciones))} textos corregidos de los ${String(contar(original.grafo.textos))} del grafo, ` +
      `en ${String(correcciones.size)} elementos. Todos respetan el original: solo ponen tildes, eñes y diéresis.`,
  );
}

function contar(textos: ReadonlyMap<string, ReadonlyMap<string, string>>): number {
  return [...textos.values()].reduce((suma, campos) => suma + campos.size, 0);
}
