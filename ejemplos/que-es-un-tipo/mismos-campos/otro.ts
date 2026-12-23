interface Posicion {
  x: number;
}
interface Velocidad {
  porPaso: number;
}

const v: Velocidad = { porPaso: 3 };
const p: Posicion = v;
