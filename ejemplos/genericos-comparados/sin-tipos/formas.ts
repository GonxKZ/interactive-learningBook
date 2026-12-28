class Nota { constructor(public valor: number) {} }
class Precio { constructor(public valor: number) {} }
class Pila<T> { datos: T[] = []; }

const notas = new Pila<Nota>();
notas.datos.push(new Precio(20));
const precios: Pila<Precio> = notas;
console.log(precios.datos.length);
