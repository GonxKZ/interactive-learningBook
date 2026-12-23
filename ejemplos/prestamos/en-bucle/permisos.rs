fn main() {
    let mut notas = vec![7, 8, 9];
    let mut permisos = Vec::new();
    for i in 0..3 {
        permisos.push(&mut notas[i]);
    }
    for nota in permisos {
        *nota += 1;
    }
}
