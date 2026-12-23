use std::cell::{Ref, RefCell};
use std::rc::{Rc, Weak};

struct Nodo<T> {
    valor: T,
    siguiente: Option<Rc<RefCell<Nodo<T>>>>,
    anterior: Option<Weak<RefCell<Nodo<T>>>>,
}

struct Cola<T> {
    primero: Option<Rc<RefCell<Nodo<T>>>>,
    ultimo: Option<Rc<RefCell<Nodo<T>>>>,
}

impl<T> Cola<T> {
    fn nueva() -> Self {
        Cola { primero: None, ultimo: None }
    }

    fn poner_al_final(&mut self, valor: T) {
        let anterior = self.ultimo.as_ref().map(Rc::downgrade);
        let nuevo = Rc::new(RefCell::new(Nodo { valor, siguiente: None, anterior }));
        match self.ultimo.replace(Rc::clone(&nuevo)) {
            Some(viejo) => viejo.borrow_mut().siguiente = Some(nuevo),
            None => self.primero = Some(nuevo),
        }
    }

    fn quitar_del_final(&mut self) -> Option<T> {
        let ultimo = self.ultimo.take()?;
        match ultimo.borrow_mut().anterior.take().and_then(|uno| uno.upgrade()) {
            Some(anterior) => {
                anterior.borrow_mut().siguiente = None;
                self.ultimo = Some(anterior);
            }
            None => self.primero = None,
        }
        Rc::into_inner(ultimo).map(|celda| celda.into_inner().valor)
    }

    // region: mirar
    fn mirar_el_primero(&self) -> Option<Ref<'_, T>> {
        let primero = self.primero.as_ref()?;
        Some(Ref::map(primero.borrow(), |nodo| &nodo.valor))
    }
    // endregion: mirar
}

fn main() {
    let mut cola = Cola::nueva();
    for n in 1..=3 {
        cola.poner_al_final(n);
    }
    println!("primero {:?}", cola.mirar_el_primero().map(|uno| *uno));
    println!("{:?} {:?}", cola.quitar_del_final(), cola.quitar_del_final());
    println!("{:?} {:?}", cola.quitar_del_final(), cola.quitar_del_final());
}
