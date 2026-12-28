class Caja<T> {
    constructor(public dentro: T) {}
}

function hondo<T>(n: number, x: T): number {
    if (n === 0) return 0;
    return 1 + hondo(n - 1, new Caja<T>(x));
}

console.log(hondo(5, 7));
