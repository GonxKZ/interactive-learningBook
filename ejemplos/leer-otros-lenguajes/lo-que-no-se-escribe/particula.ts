class Particula {
  x: number;
  v: number;

  constructor(x: number, v: number) {
    this.x = x;
    this.v = v;
  }

  mover(): void {
    this.x = this.x + this.v;
  }
}

const informar = (paso: number, p: Particula): void => {
  console.log(`paso ${paso}: x = ${p.x}`);
};

const p = new Particula(0, 3);
for (let paso = 1; paso <= 3; paso++) {
  p.mover();
  informar(paso, p);
}
