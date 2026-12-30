// node veces.ts texto gramatica.peg …
// Cuántas veces se empieza una regla, con apuntes y sin ellos, y cuáles.
import { readFileSync } from 'node:fs';
import { lee } from './peg.ts';

const [texto = '', ...archivos] = process.argv.slice(2);
for (const archivo of archivos) {
  const gramatica = readFileSync(archivo, 'utf8');
  const { memoria, llamadas } = lee(gramatica, texto);
  const noes = [...memoria.values()].filter((trozo) => trozo === null);
  const sin = lee(gramatica, texto, false).llamadas;
  console.log(
    `${archivo.padEnd(16)}con apuntes ${llamadas}, sin ellos ${sin}` +
      `, y ${noes.length} apuntes dicen que no encaja`,
  );
  const veces = new Map<string, number>();
  for (const clave of memoria.keys()) {
    const [regla = ''] = clave.split(' ');
    veces.set(regla, (veces.get(regla) ?? 0) + 1);
  }
  const deMasAMenos = [...veces].sort(([, a], [, b]) => b - a);
  console.log(`  ${deMasAMenos.map((una) => una.join(' ')).join(', ')}`);
}
