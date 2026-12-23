// node ver.ts <voraz|optima> <skylake|znver4> <árbol>
import { leer, type Arbol } from './arbol.ts';
import { baldosasDe } from './baldosas.ts';
import { optima, voraz, type Puesta } from './cubre.ts';

/** Las instrucciones, primero las de abajo. */
function escribe(
  arbol: Arbol,
  puesta: Puesta | null,
  lineas: string[],
): string {
  if (puesta === null) return arbol.nombre;
  const valores = [...puesta.huecos].map(
    ([hueco, resto]) =>
      [
        hueco,
        hueco.startsWith('R')
          ? escribe(resto, puesta.debajo.get(hueco) ?? null, lineas)
          : resto.nombre,
      ] as const,
  );
  const destino = `t${lineas.length + 1}`;
  let texto = puesta.baldosa.instruccion.replace(/\bD\b/, destino);
  for (const [hueco, valor] of valores)
    texto = texto.replaceAll(new RegExp(`\\b${hueco}\\b`, 'g'), valor);
  lineas.push(texto);
  return destino;
}

const [metodo = '', procesador = '', texto = ''] = process.argv.slice(2);
const arbol = leer(texto);
const baldosas = baldosasDe(procesador === 'skylake' ? 31 : 21);
const puesta = (metodo === 'voraz' ? voraz : optima)(baldosas, arbol);
const lineas: string[] = [];
escribe(arbol, puesta, lineas);
console.log(lineas.join('\n'));
console.log(`coste ${puesta?.coste ?? 0}`);
