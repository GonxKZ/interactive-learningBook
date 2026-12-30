use std::cell::OnceCell;

struct Texto {
    contenido: String,
    palabras: OnceCell<usize>,
}

impl Texto {
    fn cuantas_palabras(&self) -> usize {
        *self.palabras.get_or_init(|| {
            println!("contando…");
            self.contenido.split_whitespace().count()
        })
    }
}

fn main() {
    let texto = Texto { contenido: "tres tristes tigres".to_string(), palabras: OnceCell::new() };
    println!("{}", texto.cuantas_palabras());
    println!("{}", texto.cuantas_palabras());
}
