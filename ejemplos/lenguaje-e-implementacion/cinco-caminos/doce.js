function suma(a, b) {
  return a + b;
}

// Con `compilada` se pide a V8 que la compile ya. Por su cuenta esperaría a muchas más llamadas.
if (process.argv[2] === 'compilada') {
  %PrepareFunctionForOptimization(suma);
  suma(1, 2);
  suma(3, 4);
  %OptimizeFunctionOnNextCall(suma);
}
let s = 0;
for (let i = 0; i < 12; i++) if (i % 10) s = suma(s, i);
console.log('s =', s);
