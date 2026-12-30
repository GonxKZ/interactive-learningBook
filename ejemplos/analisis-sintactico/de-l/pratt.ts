// node pratt.ts 'expresión' [operador=fuerza:lado …]
// El método de Pratt con los operadores de L, contando lo que hace.
import { agrupa, dibuja, type Nodo } from './arbol.ts';
import { BINARIOS, PREFIJOS, type Lado } from './expresiones.ts';
import { crea, Lector } from './lector.ts';

type Operador = { fuerza: number; lado: Lado };
const tabla = new Map<string, Operador>();
for (const [fuerza, lado, signos] of BINARIOS)
  for (const signo of signos) tabla.set(signo, { fuerza, lado });

const notas: string[] = [];
let dentro = 0;
const nota = (texto: string) => notas.push('  '.repeat(dentro) + texto);

// region: pratt
/** Lee una expresión, hasta un operador que atraiga menos que `minimo`. */
function expresion(l: Lector, minimo: number): Nodo {
  nota(`expresion(${minimo})`);
  dentro += 1;
  let izquierda = alPrincipio(l);
  let operador = siguiente(l, minimo);
  while (operador !== null) {
    const { fuerza, lado } = operador;
    const signo = l.pasa();
    const derecha = expresion(l, lado === 'derecha' ? fuerza : fuerza + 1);
    izquierda = crea('binaria', signo, izquierda, derecha);
    operador = siguiente(l, minimo);
  }
  dentro -= 1;
  return izquierda;
}
// endregion

// region: siguiente
/** El operador que toca, si atrae lo bastante para entrar aquí. */
function siguiente(l: Lector, minimo: number): Operador | null {
  const { texto } = l.mira();
  const operador = tabla.get(texto);
  if (operador === undefined) return null;
  const entra = operador.fuerza >= minimo;
  nota(
    `${texto}   ${operador.fuerza} ${entra ? '≥' : '<'} ${minimo}, ` +
      (entra ? 'entra' : 'se queda fuera'),
  );
  return entra ? operador : null;
}
// endregion

// region: al-principio
function alPrincipio(l: Lector): Nodo {
  const ficha = l.pasa();
  nota(ficha.texto);
  const fuerza = PREFIJOS.get(ficha.texto);
  if (fuerza !== undefined)
    return crea('unaria', ficha, expresion(l, fuerza));
  if (ficha.texto === '(') {
    const nodo = expresion(l, 0);
    l.pide(')');
    return nodo;
  }
  let nodo = crea(ficha.clase, ficha);
  while (l.quita('.')) nodo = crea('campo', l.nombre(), nodo);
  return nodo;
}
// endregion

const [expresa = '', ...cambios] = process.argv.slice(2);
for (const cambio of cambios) {
  const [, signo = '', fuerza = '', lado] =
    /^(.+)=(\d+):(\w+)$/.exec(cambio) ?? [];
  if (lado !== 'izquierda' && lado !== 'derecha')
    throw new Error(`no entiendo «${cambio}»`);
  tabla.set(signo, { fuerza: Number(fuerza), lado });
}
const arbol = expresion(new Lector(expresa), 0);
if (cambios.length === 0) console.log(`${notas.join('\n')}\n`);
console.log(`${expresa}   se agrupa como   ${agrupa(arbol)}`);
if (cambios.length === 0) console.log(`\n${dibuja(arbol)}`);
