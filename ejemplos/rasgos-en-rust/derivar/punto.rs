use std::collections::HashSet;

#[derive(Debug, Clone, PartialEq, Eq, Hash, Default)]
struct Punto {
    x: i32,
    y: i32,
}

fn main() {
    let a = Punto { x: 1, y: 2 };
    let b = a.clone();
    println!("{} {:?}", a == b, Punto::default());

    let mut vistos = HashSet::new();
    vistos.insert(a);
    vistos.insert(b);
    vistos.insert(Punto::default());
    println!("{}", vistos.len());
}
