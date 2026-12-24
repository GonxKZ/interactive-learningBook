class Pila<T> {
    datos: T[] = [];
    meter(x: T): void { this.datos.push(x); }
}

function mayores<T>(p: Pila<T>, que: T): number {
    let n = 0;
    for (const x of p.datos)
        if (x > que) ++n;
    return n;
}

function llenar(cuantos: number): Pila<number> {
    const p = new Pila<number>();
    for (let i = 0; i < cuantos; ++i)
        p.meter(1000 + (i * 7919) % 1_000_003);
    return p;
}
function ocupado(): number {
    gc();
    return process.memoryUsage().heapUsed;
}

const antes = ocupado();
const muchas = llenar(1_000_000);
const ocupa = ocupado() - antes;
const pocas = llenar(10_000);
let mejor = 1000, suma = mayores(muchas, 0);
const fin = performance.now() + 3000;
while (performance.now() < fin) {
    const a = performance.now();
    suma += mayores(pocas, 500_000);
    mejor = Math.min(mejor, performance.now() - a);
}
console.error(suma);
console.log("TypeScript", ocupa / 1e6, mejor * 1e3);
