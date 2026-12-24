use std::time::Instant;

struct Pila<T> {
    datos: Vec<T>,
}
impl<T> Pila<T> {
    fn meter(&mut self, x: T) {
        self.datos.push(x);
    }
}

#[inline(never)]
fn mayores<T: PartialOrd>(p: &Pila<T>, que: &T) -> i32 {
    let mut n = 0;
    for x in &p.datos {
        if x > que { n += 1; }
    }
    n
}

fn llenar(cuantos: i64) -> Pila<i32> {
    let mut p = Pila { datos: vec![] };
    for i in 0..cuantos {
        p.meter((1000 + i * 7919 % 1_000_003) as i32);
    }
    p
}

fn main() {
    let (muchas, pocas) = (llenar(1_000_000), llenar(10_000));
    let mut mejor = 1.0_f64;
    let inicio = Instant::now();
    while inicio.elapsed().as_secs() < 3 {
        let antes = Instant::now();
        std::hint::black_box(mayores(&pocas, &500_000));
        mejor = mejor.min(antes.elapsed().as_secs_f64());
    }
    let ocupa = muchas.datos.capacity() * size_of::<i32>();
    println!("Rust {} {}", ocupa as f64 / 1e6, mejor * 1e6);
}
