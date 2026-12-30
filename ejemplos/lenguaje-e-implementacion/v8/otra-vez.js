function suma(a, b) {
  return a + b;
}

for (let i = 0; i < 200_000; i += 1) suma(i, 1);
suma('no es ', 'un número');
for (let i = 0; i < 200_000; i += 1) suma(i, 1);
