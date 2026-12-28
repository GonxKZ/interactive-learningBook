use std::cell::RefCell;
use std::rc::Rc;

struct Disco {
    canciones: RefCell<Vec<Rc<Cancion>>>,
}
struct Cancion {
    _disco: Rc<Disco>,
}

impl Drop for Disco {
    fn drop(&mut self) {
        println!("se va el disco");
    }
}

fn main() {
    let disco = Rc::new(Disco { canciones: RefCell::new(vec![]) });
    let cancion = Rc::new(Cancion { _disco: disco.clone() });
    disco.canciones.borrow_mut().push(cancion);
    println!("al disco lo sujetan {}", Rc::strong_count(&disco));
}
