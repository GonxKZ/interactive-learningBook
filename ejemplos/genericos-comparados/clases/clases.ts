class Pila<T> { datos: T[] = []; }

const notas = new Pila<number>();
const nombres = new Pila<string>();
console.log(notas.constructor === nombres.constructor);
