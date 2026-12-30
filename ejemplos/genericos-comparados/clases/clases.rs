use std::any::{Any, TypeId};

struct Pila<T> { datos: Vec<T> }

fn clase<T: Any>(_: &T) -> TypeId { TypeId::of::<T>() }

fn main() {
    let notas = Pila { datos: vec![7] };
    let nombres = Pila { datos: vec!["Ada"] };
    println!("{}", clase(&notas) == clase(&nombres));
    println!("{} {}", notas.datos[0], nombres.datos[0]);
}
