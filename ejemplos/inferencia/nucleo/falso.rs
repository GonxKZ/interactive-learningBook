mod nucleo;
use nucleo::*;

fn main() {
    let regalado = Teorema(Formula::Letra('q'));
    println!("teorema: {}", regalado.dice());
}
