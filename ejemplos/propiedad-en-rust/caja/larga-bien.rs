struct Nodo {
    resto: Option<Box<Nodo>>,
}

// region: soltar
impl Drop for Nodo {
    fn drop(&mut self) {
        let mut siguiente = self.resto.take();
        while let Some(mut nodo) = siguiente {
            siguiente = nodo.resto.take();
        }
    }
}
// endregion: soltar

fn main() {
    let mut lista = Nodo { resto: None };
    for _ in 0..1_000_000 {
        lista = Nodo { resto: Some(Box::new(lista)) };
    }
    println!("un millón de nodos, {}", lista.resto.is_some());
    drop(lista);
    println!("liberados");
}
