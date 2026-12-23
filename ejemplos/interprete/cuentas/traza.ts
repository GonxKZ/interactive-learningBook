type Nodo =
  | { clase: 'numero'; valor: number }
  | { clase: 'suma' | 'producto'; a: Nodo; b: Nodo };

function evaluar(nodo: Nodo, nivel = 0): number {
  const margen = '  '.repeat(nivel);
  if (nodo.clase === 'numero') {
    console.log(`${margen}numero -> ${nodo.valor}`);
    return nodo.valor;
  }
  console.log(`${margen}${nodo.clase}`);
  const a = evaluar(nodo.a, nivel + 1);
  const b = evaluar(nodo.b, nivel + 1);
  const valor = nodo.clase === 'suma' ? a + b : a * b;
  console.log(`${margen}${nodo.clase} -> ${valor}`);
  return valor;
}

evaluar({
  clase: 'suma',
  a: { clase: 'numero', valor: 1 },
  b: {
    clase: 'producto',
    a: { clase: 'numero', valor: 2 },
    b: { clase: 'numero', valor: 3 },
  },
});
