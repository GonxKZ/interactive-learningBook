struct Particula {
    x: i32,
    v: i32,
}

fn main() {
    let p = Particula { x: 0, v: 3 };
    let mut otra = p;
    otra.x = 100;
    println!("p.x = {}, otra.x = {}, v = {}", p.x, otra.x, otra.v);
}
