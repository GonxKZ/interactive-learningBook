use std::rc::Rc;

struct Nodo {
    valor: i32,
    resto: Pila,
}

type Pila = Option<Rc<Nodo>>;

fn poner(valor: i32, resto: &Pila) -> Pila {
    Some(Rc::new(Nodo { valor, resto: resto.clone() }))
}

fn escribir(nombre: &str, pila: &Pila) {
    print!("{nombre}:");
    let mut aqui = pila;
    while let Some(nodo) = aqui {
        print!(" {}", nodo.valor);
        aqui = &nodo.resto;
    }
    println!();
}

fn main() {
    let comun = poner(2, &poner(1, &None));
    let una = poner(10, &comun);
    let otra = poner(20, &comun);
    escribir("una", &una);
    escribir("otra", &otra);
    println!("el 2 tiene {} dueños", comun.as_ref().map_or(0, Rc::strong_count));
}
