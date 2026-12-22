struct Particula {
    x: i32,
    v: i32,
}

// region: buscar
fn buscar(caja: &[Particula], x: i32) -> Option<&Particula> {
    for p in caja {
        if p.x == x {
            return Some(p);
        }
    }
    None
}
// endregion

fn main() {
    // region: usar
    let caja = [Particula { x: 0, v: 1 }, Particula { x: 3, v: -1 }, Particula { x: 7, v: 1 }];
    for casilla in [3, 5] {
        match buscar(&caja, casilla) {
            Some(p) => println!("en la casilla {}: v = {}", casilla, p.v),
            None => println!("la casilla {} está vacía", casilla),
        }
    }
    // endregion
}
