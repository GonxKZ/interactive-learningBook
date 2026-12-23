struct Particula {
    x: f64,
    masa: f64,
}

fn main() {
    let todas = [
        Particula { x: 0.0, masa: 1.5 },
        Particula { x: 3.0, masa: 2.0 },
        Particula { x: 8.0, masa: 0.5 },
    ];
    let mut suma = 0.0;
    for una in &todas {
        suma += una.masa;
    }
    println!("{suma}, y la última está en {}", todas[2].x);
}
