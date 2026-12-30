use std::rc::Rc;

// region: arbol
struct Nodo {
    izq: Option<Rc<Nodo>>,
    der: Option<Rc<Nodo>>,
}

fn crea(altura: u32) -> Rc<Nodo> {
    if altura == 0 {
        return Rc::new(Nodo { izq: None, der: None });
    }
    Rc::new(Nodo { izq: Some(crea(altura - 1)), der: Some(crea(altura - 1)) })
}
// endregion

fn cuenta(nodo: &Nodo) -> u64 {
    match (&nodo.izq, &nodo.der) {
        (Some(izq), Some(der)) => 1 + cuenta(izq) + cuenta(der),
        _ => 1,
    }
}

// region: programa
fn main() {
    let altura = std::env::args().nth(1).map_or(18, |a| a.parse().unwrap());
    let largo = crea(altura);
    let mut nodos = 0;
    for a in (4..=altura).step_by(2) {
        for _ in 0..1_u64 << (altura - a + 4) {
            let corto = crea(a);
            nodos += cuenta(&corto);
        }
    }
    println!("{} nodos", nodos + cuenta(&largo));
}
// endregion
