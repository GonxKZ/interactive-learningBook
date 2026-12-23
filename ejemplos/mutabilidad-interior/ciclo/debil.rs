use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Estacion {
    nombre: &'static str,
    siguiente: RefCell<Option<Rc<Estacion>>>,
    anterior: RefCell<Weak<Estacion>>,
}

impl Drop for Estacion {
    fn drop(&mut self) {
        println!("se destruye {}", self.nombre);
    }
}

fn nueva(nombre: &'static str) -> Rc<Estacion> {
    Rc::new(Estacion { nombre, siguiente: RefCell::new(None), anterior: RefCell::new(Weak::new()) })
}

fn main() {
    let opera = {
        let (sol, opera) = (nueva("Sol"), nueva("Ópera"));
        *sol.siguiente.borrow_mut() = Some(Rc::clone(&opera));
        *opera.anterior.borrow_mut() = Rc::downgrade(&sol);
        println!("Sol: {} fuertes y {} débiles", Rc::strong_count(&sol), Rc::weak_count(&sol));
        println!("antes de {} está {:?}", opera.nombre, opera.anterior.borrow().upgrade().map(|una| una.nombre));
        opera
    };
    println!("antes de {} está {:?}", opera.nombre, opera.anterior.borrow().upgrade().map(|una| una.nombre));
}
