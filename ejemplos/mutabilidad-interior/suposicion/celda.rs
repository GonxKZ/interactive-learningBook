use std::cell::UnsafeCell;

struct Celda<T>(UnsafeCell<T>);

impl<T: Copy> Celda<T> {
    fn poner(&self, valor: T) {
        // SAFETY: nadie tiene una referencia a lo de dentro, y `UnsafeCell` impide usarla desde dos hilos.
        unsafe { *self.0.get() = valor };
    }

    fn leer(&self) -> T {
        // SAFETY: lo mismo. Sale una copia, así que sigue sin haber referencias a lo de dentro.
        unsafe { *self.0.get() }
    }
}

fn main() {
    let celda = Celda(UnsafeCell::new(1));
    let (una, otra) = (&celda, &celda);
    una.poner(2);
    println!("{}", otra.leer());
}
