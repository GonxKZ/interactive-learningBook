struct Particula {
    x: i32,
    v: i32,
}

impl Particula {
    fn mover(&mut self) {
        self.x = self.x + self.v;
    }
}

fn informar(paso: i32, p: &Particula) {
    println!("paso {}: x = {}", paso, p.x);
}

fn main() {
    let mut p: Particula = Particula { x: 0, v: 3 };
    // region: bucle
    for paso in 1..=3 {
        Particula::mover(&mut p);
        informar(paso, &p);
    }
    // endregion
}
