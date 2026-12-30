mod fantasma {
    use std::cell::UnsafeCell;
    use std::marker::PhantomData;

    /// Un tiempo de vida que no se puede cambiar por otro. Hace de marca.
    type Marca<'id> = PhantomData<fn(&'id ()) -> &'id ()>;

    pub struct Ficha<'id>(Marca<'id>);
    pub struct Celda<'id, T>(UnsafeCell<T>, Marca<'id>);

    pub fn con_ficha<R>(hacer: impl for<'id> FnOnce(Ficha<'id>) -> R) -> R {
        hacer(Ficha(PhantomData))
    }

    impl<'id, T> Celda<'id, T> {
        pub fn nueva(valor: T) -> Self {
            Celda(UnsafeCell::new(valor), PhantomData)
        }

        pub fn leer<'a>(&'a self, _ficha: &'a Ficha<'id>) -> &'a T {
            // SAFETY: con la ficha prestada para leer, nadie puede tenerla para cambiar.
            unsafe { &*self.0.get() }
        }

        pub fn cambiar<'a>(&'a self, _ficha: &'a mut Ficha<'id>) -> &'a mut T {
            // SAFETY: la ficha es una y está prestada en exclusiva mientras viva el resultado.
            unsafe { &mut *self.0.get() }
        }
    }
}

use fantasma::{Celda, con_ficha};

// region: uso
fn main() {
    con_ficha(|mut ficha| {
        let (una, otra) = (Celda::nueva(1), Celda::nueva(2));
        let a = una.cambiar(&mut ficha);
        let b = otra.cambiar(&mut ficha);
        std::mem::swap(a, b);
    });
}
// endregion: uso
