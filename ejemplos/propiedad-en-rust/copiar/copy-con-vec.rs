#[derive(Clone, Copy)]
struct Nota {
    puntos: Vec<u8>,
}

fn main() {
    let a = Nota { puntos: vec![7] };
    let b = a;
    println!("{}", b.puntos.len());
}
