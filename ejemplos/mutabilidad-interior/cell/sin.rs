struct Pagina {
    texto: String,
    visitas: u32,
}

impl Pagina {
    fn leer(&self) -> &str {
        self.visitas += 1;
        &self.texto
    }
}

fn main() {
    let pagina = Pagina { texto: "hola".to_string(), visitas: 0 };
    println!("{} {}", pagina.leer(), pagina.visitas);
}
