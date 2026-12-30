struct CuentaAtras(u32);

impl Iterator for CuentaAtras {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.0 == 0 {
            return None;
        }
        self.0 -= 1;
        Some(self.0 + 1)
    }
}

fn main() {
    for n in CuentaAtras(3) {
        print!("{n} ");
    }
    println!();
    println!("{}", CuentaAtras(3).sum::<u32>());
    let letras: Vec<(u32, char)> = CuentaAtras(3).zip("abc".chars()).collect();
    println!("{letras:?}");
}
