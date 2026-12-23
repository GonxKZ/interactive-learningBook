use std::cell::RefCell;
use std::rc::Rc;

struct Nodo<T> {
    valor: T,
}

struct Cola<T> {
    primero: Option<Rc<RefCell<Nodo<T>>>>,
}

impl<T> Cola<T> {
    fn mirar_el_primero(&self) -> Option<&T> {
        let primero = self.primero.as_ref()?;
        Some(&primero.borrow().valor)
    }
}

fn main() {}
