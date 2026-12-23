use std::cell::Cell;

trait Observador {
    fn ha_cambiado(&self, pixeles: u32);
}

struct Lienzo<'a> {
    observadores: Vec<&'a dyn Observador>,
}

impl Lienzo<'_> {
    fn pinta(&self, pixeles: u32) {
        for o in &self.observadores {
            o.ha_cambiado(pixeles);
        }
    }
}

struct Miniatura {
    pintados: Cell<u32>,
}

impl Observador for Miniatura {
    fn ha_cambiado(&self, pixeles: u32) {
        self.pintados.set(self.pintados.get() + pixeles);
    }
}

// region: colgado
fn main() {
    let miniatura = Miniatura { pintados: Cell::new(0) };
    let lienzo = Lienzo { observadores: vec![&miniatura] };
    lienzo.pinta(64);

    drop(miniatura); // se cierra
    lienzo.pinta(64);
}
// endregion
