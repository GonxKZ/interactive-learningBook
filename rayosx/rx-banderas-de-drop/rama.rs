pub struct Aviso(pub i32);

impl Drop for Aviso {
    fn drop(&mut self) {}
}

pub fn guardar(_aviso: Aviso) {}

pub fn quiza(entregar: bool) {
    let a = Aviso(1);
    if entregar {
        guardar(a);
    }
}

pub fn siempre() {
    let a = Aviso(2);
    guardar(a);
}
