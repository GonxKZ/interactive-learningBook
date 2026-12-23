// node reconoce.ts gramatica.peg texto …   hasta dónde llega en cada texto
import { readFileSync } from 'node:fs';
import { lee } from './peg.ts';

const [archivo = '', ...textos] = process.argv.slice(2);
const gramatica = readFileSync(archivo, 'utf8');
for (const texto of textos) {
  const { arbol } = lee(gramatica, texto);
  if (arbol === null) console.log(`${texto}   no encaja`);
  else
    console.log(`${texto}   lee ${arbol.fin} de ${texto.length} letras`);
}
