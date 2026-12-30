fn main() {
    let mut notas = vec![7, 8, 9];
    for nota in &notas {
        if *nota == 8 {
            notas.push(80);
        }
    }
}
