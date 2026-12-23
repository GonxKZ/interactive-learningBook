use std::cell::Cell;

struct Pagina {
    texto: String,
    visitas: Cell<u32>,
}

impl Pagina {
    fn leer(&self) -> &str {
        self.visitas.set(self.visitas.get() + 1);
        &self.texto
    }
}

fn main() {
    let pagina = Pagina { texto: "hola".to_string(), visitas: Cell::new(0) };
    let (una, otra) = (&pagina, &pagina);
    println!("{} {}", una.leer(), otra.leer());
    println!("{} visitas, {} bytes", pagina.visitas.get(), size_of::<Cell<u32>>());
}
