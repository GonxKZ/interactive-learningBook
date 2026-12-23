class Particula {
  constructor(x, masa) {
    this.x = x;
    this.masa = masa;
  }
}

const todas = [new Particula(0, 1.5), new Particula(3, 2), new Particula(8, 0.5)];
let suma = 0;
for (const una of todas) {
  suma += una.masa;
}
console.log(suma);
