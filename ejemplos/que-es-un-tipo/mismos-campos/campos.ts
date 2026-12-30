interface Posicion {
  x: number;
}
interface Velocidad {
  x: number;
}

const v: Velocidad = { x: 3 };
const p: Posicion = v;
console.log("está en", p.x);
