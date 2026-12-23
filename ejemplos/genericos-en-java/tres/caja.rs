use std::any::type_name;
use std::mem::size_of;

// region: caja
struct Caja<T> {
    dato: T,
}

impl<T> Caja<T> {
    #[inline(never)]
    fn dame(&self) -> &T {
        &self.dato
    }
}
// endregion

fn main() {
    // region: uso
    let fecha = Caja { dato: 1945 };
    let kilos = Caja { dato: 27000.0 };
    let nombre = Caja { dato: String::from("ENIAC") };
    println!("{} {}", fecha.dame(), kilos.dame());
    println!("{}", nombre.dame());
    println!("{}", size_of::<Caja<i32>>());
    println!("{}", size_of::<Caja<f64>>());
    println!("{}", size_of::<Caja<String>>());
    println!("{}", type_name::<Caja<i32>>());
    // endregion
}
