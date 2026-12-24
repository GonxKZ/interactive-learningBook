class Pila<T> {
    private datos: T[] = [];
    meter(x: T): void { this.datos.push(x); }
    ultimo(): T | undefined { return this.datos.at(-1); }
}

const notas = new Pila<number>();
notas.meter(7);
const n: number = notas.ultimo()!;
console.log(n + 1);
