trait Forma {
    fn area(&self) -> u64;
    fn doble(&self) -> Self;
    fn escribir_en<E: std::fmt::Write>(&self, salida: &mut E);
}

fn mostrar(_forma: &dyn Forma) {}

fn main() {}
