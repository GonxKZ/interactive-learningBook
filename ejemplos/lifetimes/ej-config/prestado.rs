fn leer(texto: &str) -> Vec<(&str, &str)> {
    let mut pares = Vec::new();
    for linea in texto.lines() {
        if let Some(par) = linea.split_once('=') {
            pares.push(par);
        }
    }
    pares
}

fn main() {
    let texto = String::from("idioma=es\nletra=grande");
    println!("{:?}", leer(&texto));
}
