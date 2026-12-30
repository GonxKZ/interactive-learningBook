struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("se destruye {}", self.0);
    }
}

// region: programa
fn elegir(_primero: Aviso, segundo: Aviso) -> Aviso {
    println!("eligiendo");
    segundo
}

fn main() {
    let uno = Aviso("uno");
    let dos = Aviso("dos");
    let mut tres = Aviso("tres");
    println!("empieza {}", tres.0);
    tres = elegir(uno, dos);
    println!("queda {}", tres.0);
}
// endregion: programa
