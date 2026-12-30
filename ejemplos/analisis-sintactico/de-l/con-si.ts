// node con-si.ts 'expresión' …   `a si c sino b`, como en Python
import { agrupa } from './arbol.ts';
import { EN_MEDIO, expresion } from './expresiones.ts';
import { crea, Lector } from './lector.ts';

// region: con-si
EN_MEDIO.set('si', {
  fuerza: 5, // menos que `o`
  sigue(l, antes, ficha, llaves) {
    const condicion = expresion(l); // acaba en `sino`, sea lo que sea
    l.pide('sino');
    const otra = expresion(l, 5, llaves); // 5 y no 6: por la derecha
    return crea('condicional', ficha, condicion, antes, otra);
  },
});
// endregion

for (const texto of process.argv.slice(2)) {
  const l = new Lector(texto);
  const arbol = expresion(l);
  if (l.mira().clase !== 'fin') l.falta('el final');
  console.log(`${texto}\n  ${agrupa(arbol)}`);
}
