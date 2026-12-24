struct Aviso {
    nombre: String,
}

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("se destruye «{}»", self.nombre);
    }
}

fn main() {
    let a = Aviso { nombre: String::from("uno") };
    let _b = a;
    println!("fin");
}
