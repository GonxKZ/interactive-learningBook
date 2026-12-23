struct Agenda {
    nombres: Vec<String>,
}

impl Agenda {
    fn primero(&self, si_no_hay: &str) -> &str {
        println!("si no hay: {si_no_hay}");
        &self.nombres[0]
    }
}

fn recortar(texto: &str) -> &str {
    texto.trim()
}

fn unir(a: &str, b: &str) -> String {
    format!("{a} {b}")
}

fn elegir(a: &str, b: &str) -> &str {
    if a.is_empty() { b } else { a }
}

fn version() -> &str {
    "1.0"
}

fn main() {}
