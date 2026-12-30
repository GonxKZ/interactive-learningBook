#[path = "cerrojo.rs"]
#[allow(dead_code)]
mod cerrojo;
use cerrojo::Cerrojo;

fn main() {
    let puntos = Cerrojo::new(vec![7]);
    let guardian = puntos.lock();
    let primero = &guardian[0];
    drop(guardian); // se suelta el cerrojo
    println!("{primero}");
}
