// node lineas.ts 'expresión' …   el árbol de cada método, o su error
import { readFileSync } from 'node:fs';
import { agrupa, type Nodo } from './arbol.ts';
import { expresion } from './expresiones.ts';
import { ErrorDeSintaxis, Lector } from './lector.ts';
import { llamadas, porNiveles } from './niveles.ts';
import { lee } from './peg.ts';

const gramatica = readFileSync('l.peg', 'utf8');

function conFuerzas(texto: string): Nodo {
  const l = new Lector(texto);
  const arbol = expresion(l);
  if (l.mira().clase !== 'fin') l.falta('el final');
  return arbol;
}
function loQueDice(lector: (texto: string) => Nodo, texto: string) {
  try {
    return agrupa(lector(texto));
  } catch (error) {
    if (!(error instanceof ErrorDeSintaxis)) throw error;
    return error.message;
  }
}

for (const texto of process.argv.slice(2)) {
  const { arbol } = lee(gramatica, texto);
  console.log(`\n${texto}`);
  const dice = loQueDice(porNiveles, texto);
  console.log(`  por niveles  ${dice} (${llamadas.length} llamadas)`);
  console.log(`  con fuerzas  ${loQueDice(conFuerzas, texto)}`);
  console.log(`  con la PEG   lee ${arbol?.fin} de ${texto.length} letras`);
}
