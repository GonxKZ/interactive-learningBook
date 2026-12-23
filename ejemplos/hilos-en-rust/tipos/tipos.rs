use std::cell::{Cell, RefCell};
use std::marker::PhantomData;
use std::rc::Rc;
use std::sync::{Arc, Mutex, MutexGuard, RwLock};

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
        i32,
        String,
        Cell<i32>,
        &Cell<i32>,
        &mut Cell<i32>,
        RefCell<i32>,
        Rc<i32>,
        Arc<i32>,
        Arc<Cell<i32>>,
        Mutex<Cell<i32>>,
        Mutex<Rc<i32>>,
        RwLock<Cell<i32>>,
        MutexGuard<'static, i32>,
        *const i32,
    );
}
// endregion: tipos
