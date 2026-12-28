use std::cell::{Cell, RefCell};
use std::marker::PhantomPinned;
use std::pin::{Pin, pin};

/// Apunta quién espera, sin quedarse con nadie.
#[derive(Default)]
struct Cartelera {
    esperan: RefCell<Vec<*const Espera>>,
}

struct Espera {
    nombre: &'static str,
    donde: Cell<Option<&'static Cartelera>>,
    _atada: PhantomPinned,
}

impl Espera {
    fn de(nombre: &'static str) -> Self {
        Espera { nombre, donde: Cell::new(None), _atada: PhantomPinned }
    }

    // region: clavado
    fn apunta(self: Pin<&Self>, cartelera: &'static Cartelera) {
        // En una sola cartelera, porque al irse solo se borra de una.
        if self.donde.get().is_none() {
            cartelera.esperan.borrow_mut().push(&raw const *self);
            self.donde.set(Some(cartelera));
        }
    }
    // endregion: clavado
}

// region: soltar
impl Drop for Espera {
    fn drop(&mut self) {
        if let Some(cartelera) = self.donde.get() {
            cartelera.esperan.borrow_mut().retain(|&otra| !std::ptr::eq(otra, self));
        }
    }
}
// endregion: soltar

impl Cartelera {
    fn quienes(&self) -> Vec<&'static str> {
        // SAFETY: solo se apunta quien está clavado, y quien está clavado se borra antes de que su sitio sea de otro.
        self.esperan.borrow().iter().map(|&una| unsafe { (*una).nombre }).collect()
    }
}

fn main() {
    let cartelera: &Cartelera = Box::leak(Box::default());
    let ada = pin!(Espera::de("Ada"));
    ada.as_ref().apunta(cartelera);
    {
        let grace = pin!(Espera::de("Grace"));
        grace.as_ref().apunta(cartelera);
        println!("esperan {:?}", cartelera.quienes());
    }
    println!("esperan {:?}", cartelera.quienes());
}
