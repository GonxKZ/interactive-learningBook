struct Aviso(i32);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("  se destruye {}", self.0);
    }
}

fn main() {
    let mut avisos: Vec<Aviso> = (1..=4).map(Aviso).collect();
    let mut vaciado = avisos.drain(..);
    drop(vaciado.next());
    std::mem::forget(vaciado);
    println!("quedan {}", avisos.len());
}
