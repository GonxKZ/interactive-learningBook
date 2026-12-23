fn leer(texto: &str) -> Vec<(&str, &str)> {
    let mut pares = Vec::new();
    for linea in texto.lines() {
        if let Some(par) = linea.split_once('=') {
            pares.push(par);
        }
    }
    pares
}

fn cargar(ruta: &str) -> Vec<(&str, &str)> {
    let texto = std::fs::read_to_string(ruta).unwrap();
    leer(&texto)
}

fn main() {
    println!("{:?}", cargar("ajustes.txt"));
}
