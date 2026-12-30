function suma(a, b) {
  return a + b;
}

for (let i = 0; i < 200_000; i += 1) suma(i, 1);
console.log(suma(2_147_483_647, 1));
