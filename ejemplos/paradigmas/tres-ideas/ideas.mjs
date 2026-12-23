const velocidades = [3, -1, 4, -1, 5, -9, 2, -6];

function recorrer(medidor) {
  for (const v of velocidades) medidor.mira(v);
  return medidor.suma;
}

const energia = {
  suma: 0,
  mira(v) { if (v > 0) this.suma += v * v; },
};

const cuantas = {
  suma: 0,
  mira() { this.suma += 1; },
};

console.log("energía:", recorrer(energia));
console.log("cuántas:", recorrer(cuantas));

const otra = Object.create(energia);
console.log("otra empieza en", otra.suma);
otra.mira(10);
console.log("otra acaba en", otra.suma, "y energía sigue en", energia.suma);
