fn main() {
    let mejor;
    {
        let notas = vec![7, 8, 9];
        mejor = &notas[2];
    }
    println!("{mejor}");
}
