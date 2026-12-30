struct Nodo {
    resto: Option<Box<Nodo>>,
}

fn main() {
    let mut lista = Nodo { resto: None };
    for _ in 0..1_000_000 {
        lista = Nodo { resto: Some(Box::new(lista)) };
    }
    eprintln!("un millón de nodos, {}", lista.resto.is_some());
}
