struct Nodo {
    valor: i32,
    resto: Option<Nodo>,
}

fn main() {
    let lista = Nodo { valor: 1, resto: None };
    println!("{}", lista.valor);
}
