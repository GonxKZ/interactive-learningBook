class Pila<T> {
    datos: T[] = [];
    meter(x: T): void { this.datos.push(x); }
}

function maximo<T>(p: Pila<T>): T {
    let m = p.datos[0];
    for (const x of p.datos)
        if (x > m) m = x;
    return m;
}

const notas = new Pila<number>();
notas.meter("nueve");
notas.meter(7);
notas.meter(10);
console.log(maximo(notas));
