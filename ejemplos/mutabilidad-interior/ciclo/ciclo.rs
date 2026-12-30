use std::cell::RefCell;
use std::rc::Rc;

struct Estacion {
    nombre: &'static str,
    siguiente: RefCell<Option<Rc<Estacion>>>,
}

impl Drop for Estacion {
    fn drop(&mut self) {
        println!("se destruye {}", self.nombre);
    }
}

fn main() {
    let sol = Rc::new(Estacion { nombre: "Sol", siguiente: RefCell::new(None) });
    let opera = Rc::new(Estacion { nombre: "Ópera", siguiente: RefCell::new(None) });
    *sol.siguiente.borrow_mut() = Some(Rc::clone(&opera));
    *opera.siguiente.borrow_mut() = Some(Rc::clone(&sol));
    println!("fuertes: {} y {}", Rc::strong_count(&sol), Rc::strong_count(&opera));
}
