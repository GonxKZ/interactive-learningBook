struct Particula {
    x: i32,
    v: i32,
}

fn frenar(p: &mut Particula) {
    p.v = p.v - 1;
}

fn main() {
    let mut p = Particula { x: 0, v: 3 };
    frenar(&mut p);
    println!("x = {}, v = {}", p.x, p.v);
}
