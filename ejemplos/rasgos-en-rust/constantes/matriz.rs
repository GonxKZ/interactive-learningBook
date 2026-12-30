struct Matriz<const FILAS: usize, const COLUMNAS: usize>([[i32; COLUMNAS]; FILAS]);

fn por<const F: usize, const M: usize, const C: usize>(a: &Matriz<F, M>, b: &Matriz<M, C>) -> Matriz<F, C> {
    let mut salida = [[0; C]; F];
    for f in 0..F {
        for c in 0..C {
            for m in 0..M {
                salida[f][c] += a.0[f][m] * b.0[m][c];
            }
        }
    }
    Matriz(salida)
}

fn main() {
    let a = Matriz([[1, 2, 3], [4, 5, 6]]);
    let b = Matriz([[1], [0], [2]]);
    println!("{:?}, {} bytes", por(&a, &b).0, size_of_val(&a));
}
