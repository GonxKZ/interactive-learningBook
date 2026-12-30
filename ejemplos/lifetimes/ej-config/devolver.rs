struct Config<'a> {
    texto: String,
    pares: Vec<(&'a str, &'a str)>,
}

fn leer(texto: &str) -> Vec<(&str, &str)> {
    texto.lines().filter_map(|linea| linea.split_once('=')).collect()
}

fn cargar<'a>() -> Config<'a> {
    let mut config = Config { texto: String::from("idioma=es\nletra=grande"), pares: Vec::new() };
    config.pares = leer(&config.texto);
    config
}

fn main() {
    println!("{:?}", cargar().pares);
}
