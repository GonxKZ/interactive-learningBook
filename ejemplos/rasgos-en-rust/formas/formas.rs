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
    let mut total = 0;
    for forma in formas {
        total += forma.area();
    }
    total
}

fn total_dyn(formas: &[&dyn Forma]) -> u64 {
    let mut total = 0;
    for forma in formas {
        total += forma.area();
    }
    total
}

fn main() {
    let cuadrados = [Cuadrado(1), Cuadrado(2)];
    let rectangulos = [Rectangulo(2, 3)];
    println!("{}", total_generico(&cuadrados) + total_generico(&rectangulos));
    println!("{}", total_dyn(&[&cuadrados[0], &cuadrados[1], &rectangulos[0]]));
}
