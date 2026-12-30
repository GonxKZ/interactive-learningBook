// Las expresiones de L con una función por cada escalón de su gramática.
// node niveles.ts 'expresión'   a quién llama cada función
import type { Nodo } from './arbol.ts';
import { crea, Lector } from './lector.ts';

const REGLAS = (
  'expresion conjuncion negacion igualdad orden suma producto unario ' +
  'sufijo primario'
).split(' ');
export let llamadas: string[] = [];
/** Apunta una llamada, sangrada según el escalón. */
const entra = (l: Lector, regla: string): void => {
  const sangria = '  '.repeat(REGLAS.indexOf(regla));
  llamadas.push(`${sangria}${regla}`.padEnd(30) + l.mira().texto);
};

// region: arriba
function expresion(l: Lector): Nodo {
  entra(l, 'expresion');
  let izquierda = conjuncion(l);
  while (l.hay('o'))
    izquierda = crea('binaria', l.pasa(), izquierda, conjuncion(l));
  return izquierda;
}
function conjuncion(l: Lector): Nodo {
  entra(l, 'conjuncion');
  let izquierda = negacion(l);
  while (l.hay('y'))
    izquierda = crea('binaria', l.pasa(), izquierda, negacion(l));
  return izquierda;
}
function negacion(l: Lector): Nodo {
  entra(l, 'negacion');
  if (l.hay('no')) return crea('unaria', l.pasa(), negacion(l));
  return igualdad(l);
}
function igualdad(l: Lector): Nodo {
  entra(l, 'igualdad');
  const izquierda = orden(l);
  if (!l.hay('==') && !l.hay('!=')) return izquierda;
  return crea('binaria', l.pasa(), izquierda, orden(l));
}
// endregion
function orden(l: Lector): Nodo {
  entra(l, 'orden');
  const izquierda = suma(l);
  if (!['<', '<=', '>', '>='].some((s) => l.hay(s))) return izquierda;
  return crea('binaria', l.pasa(), izquierda, suma(l));
}
// region: suma
/** suma = producto , { ( "+" | "-" | "++" ) , producto } ; */
function suma(l: Lector): Nodo {
  entra(l, 'suma');
  let izquierda = producto(l);
  while (l.hay('+') || l.hay('-') || l.hay('++'))
    izquierda = crea('binaria', l.pasa(), izquierda, producto(l));
  return izquierda;
}
/** producto = unario , { ( "*" | "/" | "%" ) , unario } ; */
function producto(l: Lector): Nodo {
  entra(l, 'producto');
  let izquierda = unario(l);
  while (l.hay('*') || l.hay('/') || l.hay('%'))
    izquierda = crea('binaria', l.pasa(), izquierda, unario(l));
  return izquierda;
}
/** unario = "-" , unario | sufijo ; */
function unario(l: Lector): Nodo {
  entra(l, 'unario');
  if (l.hay('-')) return crea('unaria', l.pasa(), unario(l));
  return sufijo(l);
}
// endregion
function sufijo(l: Lector): Nodo {
  entra(l, 'sufijo');
  let nodo = primario(l);
  for (;;) {
    const ficha = l.mira();
    if (l.quita('.'))
      nodo = crea('campo', { ...ficha, texto: l.nombre().texto }, nodo);
    else if (l.quita('('))
      nodo = crea(
        'llamada',
        ficha,
        nodo,
        ...l.lista(')', () => expresion(l)),
      );
    else return nodo;
  }
}
function primario(l: Lector): Nodo {
  entra(l, 'primario');
  const { clase } = l.mira();
  if (['nombre', 'entero', 'real', 'texto'].includes(clase))
    return crea(clase, l.pasa());
  if (l.hay('cierto') || l.hay('falso')) return crea('bool', l.pasa());
  if (!l.quita('(')) return l.falta('una expresión');
  const dentro = expresion(l);
  l.pide(')');
  return dentro;
}

export function porNiveles(texto: string): Nodo {
  llamadas = [];
  const l = new Lector(texto);
  const arbol = expresion(l);
  if (l.mira().clase !== 'fin') l.falta('el final');
  return arbol;
}

if (import.meta.main) {
  porNiveles(process.argv[2] ?? '');
  console.log(llamadas.join('\n'));
  console.log(`\nllamadas: ${llamadas.length}`);
}
