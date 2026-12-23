trait Forma {
    fn area(&self) -> u64;
    fn doble(&self) -> Self
    where
        Self: Sized;
    fn escribir_en(&self, salida: &mut dyn std::fmt::Write);
}

struct Cuadrado(u64);

impl Forma for Cuadrado {
    fn area(&self) -> u64 {
        self.0 * self.0
    }

    fn doble(&self) -> Self {
        Cuadrado(self.0 * 2)
    }

    fn escribir_en(&self, salida: &mut dyn std::fmt::Write) {
        write!(salida, "cuadrado de {}", self.0).unwrap();
    }
}

fn main() {
    let grande = Cuadrado(2).doble();
    let forma: &dyn Forma = &grande;
    let mut texto = String::new();
    forma.escribir_en(&mut texto);
    println!("{texto}, área {}", forma.area());
}
