class Pila<T> {
    datos: T[] = [];
    constructor(private vale: (x: unknown) => x is T) {}
    meter(x: unknown): boolean {
        if (!this.vale(x)) return false;
        this.datos.push(x);
        return true;
    }
}

const esNumero = (x: unknown): x is number => typeof x === "number";
const notas = new Pila(esNumero);
const leidas: unknown = JSON.parse('[7, "nueve", 10]');
if (Array.isArray(leidas))
    for (const x of leidas) console.log(x, notas.meter(x));
console.log(notas.datos);
