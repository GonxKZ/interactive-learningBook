// region: contar
fn contar(texto: String) -> (String, usize) {
    let cuantas = texto.len();
    (texto, cuantas)
}

fn main() {
    let nota = String::from("hola");
    let (nota, cuantas) = contar(nota);
    println!("«{nota}» tiene {cuantas}");
}
// endregion: contar
