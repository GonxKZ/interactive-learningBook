// node expresa.ts 'expresión' …   el árbol de cada una
import { dibuja } from './arbol.ts';
import { expresion } from './expresiones.ts';
import { ErrorDeSintaxis, Lector } from './lector.ts';

for (const texto of process.argv.slice(2)) {
  console.log(`\n${texto}`);
  try {
    const l = new Lector(texto);
    const arbol = expresion(l);
    if (l.mira().clase !== 'fin') l.falta('el final');
    for (const { message } of l.errores) console.log(`  ${message}`);
    if (l.errores.length === 0) console.log(dibuja(arbol, false, '  '));
  } catch (error) {
    if (!(error instanceof ErrorDeSintaxis)) throw error;
    console.log(`  ${error.message}`);
  }
}
