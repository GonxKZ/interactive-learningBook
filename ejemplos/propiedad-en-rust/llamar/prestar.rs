fn contar(texto: &String) -> usize {
    texto.len()
}

fn main() {
    let nota = String::from("hola");
    let cuantas = contar(&nota);
    println!("«{nota}» tiene {cuantas}");
}
