// region: suma
function suma(a, b) {
  return a + b;
}
// endregion

for (let i = 0; i < 200_000; i += 1) suma(i, 1);
console.log(suma('no es ', 'un número'));
console.log(suma(2, 3));
