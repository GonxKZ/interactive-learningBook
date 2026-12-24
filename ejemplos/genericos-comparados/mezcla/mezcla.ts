class Pila<T> {
    datos: T[] = [];
    meter(x: T): void { this.datos.push(x); }
}

function ocupado(): number {
    gc();
    return process.memoryUsage().heapUsed;
}

const antes = ocupado();
const notas = new Pila<number | string>();
for (let i = 0; i < 1_000_000; ++i) notas.meter(i + 0.5);
const medios = ocupado();
notas.meter("nueve");
const texto = ocupado();

const cadaUna = (bytes: number) => Math.round(bytes / 1_000_000);
console.log(`un millón de números, a ${cadaUna(medios - antes)} bytes`);
console.log(`y con un texto más, a ${cadaUna(texto - antes)}`);
