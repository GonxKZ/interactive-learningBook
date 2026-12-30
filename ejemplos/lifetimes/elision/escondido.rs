struct Trozo<'a> {
    texto: &'a str,
}

fn mitad(texto: &str) -> Trozo {
    Trozo { texto: &texto[..texto.len() / 2] }
}

fn main() {
    println!("{}", mitad("hola a todos").texto);
}
