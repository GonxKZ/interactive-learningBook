// Una regla que no es monótona: si al salir está, al entrar no está.
import { readFileSync } from 'node:fs';
import { VACIO, escribe, iguales, une } from './conjuntos.ts';
import type { Conjunto } from './conjuntos.ts';
import { de } from './grafo.ts';
import { leer } from './ir.ts';
import type { Analisis } from './marco.ts';
import { porVueltas } from './resuelve.ts';

// region: regla
const alReves: Analisis<Conjunto> = {
  hacia: 'atras',
  alEmpezar: VACIO,
  enElBorde: VACIO,
  junta: une,
  cruza: ({ operacion }, hecho) => {
    if (operacion !== 'si') return hecho;
    return hecho.has('x') ? VACIO : new Set(['x']);
  },
  iguales,
  escribe,
};
// endregion

const funcion = leer(readFileSync('espera.ir', 'utf8'));
let vuelta = 0;
try {
  porVueltas(funcion, alReves, undefined, ({ deja }) => {
    vuelta += 1;
    const dice = escribe(de(deja, 'espera')) === 'x' ? 'sí' : 'no';
    console.log(
      `vuelta ${vuelta}  ¿está x al entrar en «espera»? ${dice}`,
    );
    if (vuelta === 6) throw new Error('y así siempre');
  });
} catch (e) {
  console.log(e instanceof Error ? e.message : e);
}
