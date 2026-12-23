struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("  se destruye {}", self.0);
    }
}

fn guardar(aviso: Aviso) {
    println!("  guardar tiene {}", aviso.0);
}

// region: rama
fn quiza(entregar: bool) {
    let a = Aviso("a");
    if entregar {
        guardar(a);
    }
    println!("  última línea");
}
// endregion: rama

fn main() {
    println!("sin entregar:");
    quiza(false);
    println!("entregando:");
    quiza(true);
}
