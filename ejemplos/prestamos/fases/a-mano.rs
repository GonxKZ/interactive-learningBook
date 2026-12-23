fn main() {
    let mut notas = vec![7, 8, 9];
    let destino = &mut notas;
    destino.push(notas.len());
    println!("{notas:?}");
}
