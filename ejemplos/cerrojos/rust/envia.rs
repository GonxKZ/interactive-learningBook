#[path = "cerrojo.rs"]
#[allow(dead_code)]
mod cerrojo;
use cerrojo::Cerrojo;
use std::rc::Rc;

fn main() {
    let cuenta = Cerrojo::new(Rc::new(7));
    std::thread::scope(|s| {
        s.spawn(|| println!("{}", **cuenta.lock()));
    });
}
