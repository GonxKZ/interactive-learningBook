struct Particula {
    x: i32,
}

fn main() {
    let mut caja = vec![Particula { x: 7 }];
    let primera = &caja[0];
    caja.push(Particula { x: 20 });
    println!("está en {}", primera.x);
}
