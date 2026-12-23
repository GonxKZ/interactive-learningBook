trait Resumen {
    fn largo(&self) -> usize;

    fn resumen(&self) -> String {
        format!("algo de {} letras", self.largo())
    }
}

impl Resumen for str {
    fn largo(&self) -> usize {
        self.chars().count()
    }
}

impl Resumen for u32 {
    fn largo(&self) -> usize {
        self.to_string().len()
    }

    fn resumen(&self) -> String {
        format!("un número de {} cifras", self.largo())
    }
}

fn main() {
    println!("{}", "hola".resumen());
    println!("{}", 2026_u32.resumen());
}
