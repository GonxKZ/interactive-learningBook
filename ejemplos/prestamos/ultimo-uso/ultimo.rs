fn main() {
    let mut notas = vec![7, 8, 9];
    let primera = &notas[0];
    println!("{primera}");
    notas.push(10);
    println!("{}", notas.len());
}
