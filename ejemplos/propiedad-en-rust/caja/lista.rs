struct Nodo {
    valor: i32,
    resto: Option<Box<Nodo>>,
}

impl Drop for Nodo {
    fn drop(&mut self) {
        println!("se destruye el {}", self.valor);
    }
}

fn main() {
    let tres = Nodo { valor: 3, resto: None };
    let dos = Nodo { valor: 2, resto: Some(Box::new(tres)) };
    let uno = Nodo { valor: 1, resto: Some(Box::new(dos)) };
    println!("la lista empieza en {}", uno.valor);
    println!("y sigue: {}", uno.resto.is_some());
}
