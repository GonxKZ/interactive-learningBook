fn main() {
    let notas = vec![7, 8, 9];
    let primera = &notas[0];
    drop(notas);
    println!("{primera}");
}
