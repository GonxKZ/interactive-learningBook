use std::cell::RefCell;
use std::rc::Rc;

struct Alumna {
    nombre: &'static str,
    curso: Rc<RefCell<Vec<String>>>,
}

impl Alumna {
    fn apuntarse(&self) {
        self.curso.borrow_mut().push(self.nombre.to_string());
    }
}

fn main() {
    let curso = Rc::new(RefCell::new(vec![]));
    let ada = Alumna { nombre: "Ada", curso: Rc::clone(&curso) };
    let grace = Alumna { nombre: "Grace", curso };
    ada.apuntarse();
    grace.apuntarse();
    println!("{:?}", ada.curso.borrow());
}
