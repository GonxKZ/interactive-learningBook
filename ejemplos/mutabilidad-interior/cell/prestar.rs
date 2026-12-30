use std::cell::Cell;

fn main() {
    let nombre = Cell::new("Ada".to_string());
    println!("{}", nombre.get());
}
