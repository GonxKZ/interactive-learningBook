use std::fmt::Display;

fn guardar<'a, T: Display + 'a>(cosa: T) -> Box<dyn Display + 'a> {
    Box::new(cosa)
}

fn main() {
    println!("{}", guardar(7));
}
