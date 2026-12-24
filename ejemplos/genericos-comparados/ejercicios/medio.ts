class Pila<T> {
    datos: T[] = [];
    meter(x: T): void { this.datos.push(x); }
}

const notas = new Pila<number>();
notas.meter(7.5);
console.log(notas.datos[0]);
