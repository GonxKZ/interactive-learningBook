use std::fmt::Display;

struct Pila<T> { datos: Vec<T> }

fn por_elemento<T>(_: &Pila<T>) -> usize { size_of::<T>() }

fn main() {
    let notas = Pila { datos: vec![7, 10] };
    let mezcla: Pila<Box<dyn Display>> =
        Pila { datos: vec![Box::new(7), Box::new("nueve"), Box::new(2.5)] };
    println!("{} bytes cada una", por_elemento(&notas));
    println!("{} bytes cada una", por_elemento(&mezcla));
    for x in &mezcla.datos { print!("{x} "); }
    println!("y {} notas", notas.datos.len());
}
