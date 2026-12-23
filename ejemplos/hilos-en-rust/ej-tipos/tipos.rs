use std::cell::{Cell, RefCell};
use std::marker::PhantomData;
use std::rc::Rc;
use std::sync::mpsc::Receiver;
use std::sync::{Arc, Mutex};

/// Lo que se contesta mientras nadie diga otra cosa.
trait DeEntrada {
    const SEND: &str = "no";
    const SYNC: &str = "no";
}

struct Manda<T>(PhantomData<T>);
struct Comparte<T>(PhantomData<T>);
impl<T> DeEntrada for Manda<T> {}
impl<T> DeEntrada for Comparte<T> {}

// Si `T` cumple el rasgo, esta constante tapa la de entrada.
impl<T: Send> Manda<T> {
    const SEND: &str = "sí";
}
impl<T: Sync> Comparte<T> {
    const SYNC: &str = "sí";
}

macro_rules! tabla {
    ($($tipo:ty),* $(,)?) => {
        $(println!("{:24} {:4} {}", stringify!($tipo), Manda::<$tipo>::SEND, Comparte::<$tipo>::SYNC);)*
    };
}

// region: tipos
fn main() {
    println!("{:24} {:4} {}", "", "Send", "Sync");
    tabla!(
        Vec<Rc<i32>>,
        Option<Arc<String>>,
        (i32, Cell<u8>),
        &RefCell<i32>,
        &mut Vec<Cell<i32>>,
        Arc<Mutex<Vec<u8>>>,
        Arc<RefCell<i32>>,
        Box<dyn Fn()>,
        Box<dyn Fn() + Send>,
        Receiver<i32>,
    );
}
// endregion: tipos
