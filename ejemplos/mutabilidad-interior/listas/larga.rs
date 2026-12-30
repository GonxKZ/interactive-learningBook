use std::rc::Rc;

struct Nodo {
    _resto: Option<Rc<Nodo>>,
}

fn main() {
    let mut pila = None;
    for _ in 0..1_000_000 {
        pila = Some(Rc::new(Nodo { _resto: pila }));
    }
    println!("hecha");
    drop(pila);
    println!("destruida");
}
