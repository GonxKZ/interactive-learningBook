use std::cell::Cell;

fn main() {
    let nombre = Cell::new("Ada".to_string());
    let (una, otra) = (&nombre, &nombre);

    let antes = una.replace("Grace".to_string());
    let ahora = otra.take();
    println!("{antes}, {ahora} y {:?}", nombre.into_inner());
}
