// Guardar una referencia a un elemento y después añadir otro al mismo vector.
fn main() {
    let mut lecturas = vec![12, 7, 30];
    let primera = &lecturas[0];
    lecturas.push(41);
    println!("primera lectura: {primera}");
}
