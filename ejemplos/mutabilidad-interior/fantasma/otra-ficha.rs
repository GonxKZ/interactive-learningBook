use std::cell::UnsafeCell;
use std::marker::PhantomData;

/// Un tiempo de vida que no se puede cambiar por otro. Hace de marca.
type Marca<'id> = PhantomData<fn(&'id ()) -> &'id ()>;

struct Ficha<'id>(Marca<'id>);
struct Celda<'id, T>(UnsafeCell<T>, Marca<'id>);

fn con_ficha<R>(hacer: impl for<'id> FnOnce(Ficha<'id>) -> R) -> R {
    hacer(Ficha(PhantomData))
}

impl<'id, T> Celda<'id, T> {
    fn nueva(valor: T) -> Self {
        Celda(UnsafeCell::new(valor), PhantomData)
    }

    fn leer<'a>(&'a self, _ficha: &'a Ficha<'id>) -> &'a T {
        // SAFETY: con la ficha prestada para leer, nadie puede tenerla para cambiar.
        unsafe { &*self.0.get() }
    }

    fn cambiar<'a>(&'a self, _ficha: &'a mut Ficha<'id>) -> &'a mut T {
        // SAFETY: la ficha es una y está prestada en exclusiva mientras viva el resultado.
        unsafe { &mut *self.0.get() }
    }
}

// region: uso
fn main() {
    con_ficha(|ficha| {
        let celda = Celda::nueva(1);
        println!("{}", celda.leer(&ficha));
        con_ficha(|otra| println!("{}", celda.leer(&otra)));
    });
}
// endregion: uso
