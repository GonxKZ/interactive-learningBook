// node camina.ts lineas.txt          por dónde pasa el autómata en cada ficha
// node camina.ts lineas.txt corta    lo mismo, si cortara en cuanto valga
import { readFileSync } from 'node:fs';
import { claseDe, determiniza, minimiza, thompson } from './automata.ts';
import { leidas } from './reglas.ts';

const afd = minimiza(determiniza(thompson(leidas())));
const [archivo = '', modo = 'larga'] = process.argv.slice(2);

// region: camina
/** Lee desde `i` hasta que no hay por dónde seguir, y apunta todo. */
function camina(letras: string[], i: number) {
  const estados = [0];
  const buenos: { clase: string; fin: number }[] = [];
  for (let fin = i + 1; fin <= letras.length; fin++) {
    const letra = letras[fin - 1] ?? '';
    const otro = afd.tabla[estados.at(-1) ?? 0]?.[claseDe(afd, letra)];
    // La letra que no encaja también se ha mirado.
    if (otro === null || otro === undefined)
      return { estados, buenos, miradas: estados.length };
    estados.push(otro);
    const clase = afd.finales[otro];
    if (clase) buenos.push({ clase, fin });
    if (clase && modo === 'corta') break; // lo primero que valga
  }
  return { estados, buenos, miradas: estados.length - 1 };
}
// endregion

for (const linea of readFileSync(archivo, 'utf8').trimEnd().split('\n')) {
  const letras = [...linea.normalize('NFC')];
  console.log(`«${linea}»`);
  let [i, consultas, fichas] = [0, 0, 0];
  while (i < letras.length) {
    const { estados, buenos, miradas } = camina(letras, i);
    consultas += miradas;
    const { clase = 'nada', fin = letras.length } = buenos.at(-1) ?? {};
    if (clase !== 'nada' && clase !== 'hueco') fichas += 1;
    const texto = clase === 'hueco' ? '' : letras.slice(i, fin).join('');
    const vale = buenos.map((bueno) => bueno.fin).join(' ');
    console.log(
      `${String(i + 1).padStart(3)}  ${clase.padEnd(9)}  ${texto.padEnd(8)} ` +
        `por ${estados.join(' ')} · vale tras ${vale || 'nada'}`,
    );
    i = fin;
  }
  console.log(
    `${letras.length} caracteres, ${fichas} fichas, ${consultas} consultas\n`,
  );
}
