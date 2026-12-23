use std::rc::Rc;

struct Particula {
    x: f64,
    velocidad: f64,
}

// region: paso
impl Particula {
    fn mueve(&self) -> Particula {
        let x = self.x + self.velocidad;
        let rebota = !(0.0..=1.0).contains(&x);
        Particula { x, velocidad: if rebota { -self.velocidad } else { self.velocidad } }
    }
}

fn paso(particulas: &mut [Rc<Particula>]) {
    for p in particulas {
        *p = Rc::new(p.mueve());
    }
}
// endregion

fn main() {
    let mut particulas: Vec<_> = (0..100_000)
        .map(|i| {
            let velocidad = f64::from(i % 7 - 3) / 64.0;
            Rc::new(Particula { x: f64::from(i) / 100_000.0, velocidad })
        })
        .collect();
    for _ in 0..300 {
        paso(&mut particulas);
    }
    let suma: f64 = particulas.iter().map(|p| p.x).sum();
    println!("suma de las posiciones: {suma:.6}");
}
