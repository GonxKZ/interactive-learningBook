#[derive(PartialEq)]
struct Punto {
    x: i32,
}

fn main() {
    let p = Punto { x: 1 };
    if p == (Punto { x: 1 }) {
        println!("es el mismo");
    }
}
