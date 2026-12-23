fn primera_palabra(texto: &str) -> &str {
    match texto.find(' ') {
        Some(donde) => &texto[..donde],
        None => texto,
    }
}

fn main() {
    let mut saludo = String::from("hola a todos");
    let palabra = primera_palabra(&saludo);
    saludo.clear();
    println!("{palabra}");
}
