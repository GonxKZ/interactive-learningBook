use std::cell::RefCell;
use std::rc::Rc;

struct Nodo {
    nombre: &'static str,
    otro: RefCell<Option<Rc<Nodo>>>,
}

impl Drop for Nodo {
    fn drop(&mut self) {
        println!("se destruye {}", self.nombre);
    }
}

fn nodo(nombre: &'static str) -> Rc<Nodo> {
    Rc::new(Nodo { nombre, otro: RefCell::new(None) })
}

fn main() {
    let _suelto = nodo("suelto");
    let a = nodo("a");
    let b = nodo("b");
    *a.otro.borrow_mut() = Some(b.clone());
    *b.otro.borrow_mut() = Some(a.clone());
    println!("última línea");
}
