// La regla con recursión por la izquierda, copiada tal cual.
import type { Nodo } from './arbol.ts';
import { crea, Lector } from './lector.ts';

// region: cuelga
/** resta = resta , "-" , NOMBRE | NOMBRE ; */
function resta(l: Lector): Nodo {
  const izquierda = resta(l); // empieza por otra resta
  return crea(
    'binaria',
    l.pide('-'),
    izquierda,
    crea('nombre', l.nombre()),
  );
}
// endregion

const l = new Lector('a - b - c');
try {
  resta(l);
} catch (error) {
  console.log(String(error));
  console.log(`fichas leídas: ${l.toca}`);
}
