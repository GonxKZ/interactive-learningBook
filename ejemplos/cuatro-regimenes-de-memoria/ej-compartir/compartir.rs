use std::rc::Rc;

// region: programa
struct Mapa {
    casillas: Vec<u8>,
}

fn main() {
    let mapa = Rc::new(Mapa { casillas: vec![1; 10_000_000] });
    let jugadores: Vec<_> = (0..50).map(|_| Rc::clone(&mapa)).collect();
    let vistas: usize = jugadores.iter().map(|suyo| suyo.casillas.len()).sum();
    println!("{} jugadores ven {vistas} casillas", jugadores.len());
}
// endregion
