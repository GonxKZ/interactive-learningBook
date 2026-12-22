#[derive(Clone, Copy)]
struct Particula {
    x: i32,
}

fn main() {
    let p = Particula { x: 0 };
    let mut otra = p;
    otra.x = 100;
    println!("p.x = {}, otra.x = {}", p.x, otra.x);
}
