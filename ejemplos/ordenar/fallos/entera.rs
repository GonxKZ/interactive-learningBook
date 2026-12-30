/// Un millón de números al azar, los mismos que en entera.cpp.
fn al_azar() -> Vec<u32> {
    let mut x: u32 = 12345;
    (0..1 << 20)
        .map(|_| {
            x ^= x << 13;
            x ^= x >> 17;
            x ^= x << 5;
            x
        })
        .collect()
}

fn main() {
    let mut v = al_azar();
    if std::env::args().nth(1).as_deref() == Some("ordena") {
        v.sort_unstable();
    }
    println!("{}", v[7]);
}
