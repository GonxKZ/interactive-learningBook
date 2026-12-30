trait Forma {
    fn area(&self) -> u64;
}

struct Cuadrado(u64);
struct Rectangulo(u64, u64);

impl Forma for Cuadrado {
    fn area(&self) -> u64 {
        self.0 * self.0
    }
}

impl Forma for Rectangulo {
    fn area(&self) -> u64 {
        self.0 * self.1
    }
}

fn total_generico<T: Forma>(formas: &[T]) -> u64 {
    formas.iter().map(|forma| forma.area()).sum()
}

fn main() {
    println!("{}", total_generico(&[Cuadrado(1), Rectangulo(2, 3)]));
}
