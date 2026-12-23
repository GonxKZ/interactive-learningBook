fn main() {
    let mut notas = vec![7, 8, 9];
    let mut permisos = Vec::new();
    for nota in notas.iter_mut() {
        permisos.push(nota);
    }
    for nota in permisos {
        *nota += 1;
    }
    println!("{notas:?}");
}
