use std::sync::mpsc;
use std::thread;

#[derive(Debug)]
enum Forma {
    Circulo(f64),
    Caja(f64, f64),
}

trait Area {
    fn area(&self) -> f64;
}

impl Area for Forma {
    fn area(&self) -> f64 {
        match self {
            Forma::Circulo(radio) => 3.14 * radio * radio,
            Forma::Caja(ancho, alto) => ancho * alto,
        }
    }
}

fn main() {
    let (envia, recibe) = mpsc::channel();
    thread::spawn(move || {
        for forma in [Forma::Circulo(1.0), Forma::Caja(2.0, 3.0)] {
            envia.send(forma).unwrap();
        }
    });
    while let Ok(forma) = recibe.recv() {
        println!("{forma:?} mide {}", forma.area());
    }
}
