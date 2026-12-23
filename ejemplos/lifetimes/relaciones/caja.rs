use std::fmt::Display;

fn guardar<'a, T: Display>(cosa: T) -> Box<dyn Display + 'a> {
    Box::new(cosa)
}

fn main() {
    println!("{}", guardar(7));
}
