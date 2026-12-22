struct Particula {
    x: i32,
    v: i32,
}

fn main() {
    let mut p = Particula { x: 0, v: 3 };
    p.vel = 10;
    println!("{} {}", p.x, p.v);
}
