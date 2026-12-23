struct Particula {
    x: i32,
    v: i32,
}

fn main() {
    // region: vigilar
    let mut caja = vec![Particula { x: 0, v: 3 }, Particula { x: 10, v: 3 }];
    let vigilada = &mut caja[1];
    caja.push(Particula { x: 20, v: 3 });
    vigilada.v = 0;
    println!("la partícula 1 está en {} y va a {}", caja[1].x, caja[1].v);
    // endregion
}
