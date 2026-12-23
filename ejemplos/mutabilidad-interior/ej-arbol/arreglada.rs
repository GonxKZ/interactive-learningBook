use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Carpeta {
    nombre: &'static str,
    dentro_de: RefCell<Weak<Carpeta>>,
    hijas: RefCell<Vec<Rc<Carpeta>>>,
}

impl Carpeta {
    fn nueva(nombre: &'static str) -> Rc<Carpeta> {
        Rc::new(Carpeta { nombre, dentro_de: RefCell::new(Weak::new()), hijas: RefCell::new(vec![]) })
    }

    fn meter(madre: &Rc<Carpeta>, hija: Rc<Carpeta>) {
        *hija.dentro_de.borrow_mut() = Rc::downgrade(madre);
        madre.hijas.borrow_mut().push(hija);
    }

    fn ruta(&self) -> String {
        match self.dentro_de.borrow().upgrade() {
            Some(madre) => format!("{}/{}", madre.ruta(), self.nombre),
            None => self.nombre.to_string(),
        }
    }
}

impl Drop for Carpeta {
    fn drop(&mut self) {
        println!("se destruye {}", self.nombre);
    }
}

// region: uso
fn main() {
    let casa = Carpeta::nueva("casa");
    let fotos = Carpeta::nueva("fotos");
    Carpeta::meter(&casa, Rc::clone(&fotos));
    Carpeta::meter(&fotos, Carpeta::nueva("playa"));
    println!("{}", fotos.hijas.borrow()[0].ruta());
    drop(casa);
    println!("{}", fotos.ruta());
}
// endregion: uso
