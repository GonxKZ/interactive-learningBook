// region: evaluar
type Nodo =
  | { clase: 'numero'; valor: number }
  | { clase: 'suma'; a: Nodo; b: Nodo }
  | { clase: 'producto'; a: Nodo; b: Nodo };

function evaluar(nodo: Nodo): number {
  switch (nodo.clase) {
    case 'numero':
      return nodo.valor;
    case 'suma':
      return evaluar(nodo.a) + evaluar(nodo.b);
    case 'producto':
      return evaluar(nodo.a) * evaluar(nodo.b);
  }
}
// endregion

// region: arboles
const uno: Nodo = { clase: 'numero', valor: 1 };
const dos: Nodo = { clase: 'numero', valor: 2 };
const tres: Nodo = { clase: 'numero', valor: 3 };

const primero: Nodo = {
  clase: 'suma',
  a: uno,
  b: { clase: 'producto', a: dos, b: tres },
};
const segundo: Nodo = {
  clase: 'producto',
  a: { clase: 'suma', a: uno, b: dos },
  b: tres,
};
console.log(evaluar(primero), evaluar(segundo));
// endregion
