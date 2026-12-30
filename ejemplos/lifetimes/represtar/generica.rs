fn recibir<T>(_cosa: T) {}

fn main() {
    let mut notas = vec![7];
    let una = &mut notas;
    recibir(una);
    una.push(10);
}
