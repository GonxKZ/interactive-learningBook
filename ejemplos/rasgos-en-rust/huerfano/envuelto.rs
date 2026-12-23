use std::fmt;

struct Bytes(Vec<u8>);

impl fmt::Display for Bytes {
    fn fmt(&self, salida: &mut fmt::Formatter) -> fmt::Result {
        write!(salida, "{} bytes", self.0.len())
    }
}

fn main() {
    println!("{}", Bytes(vec![7, 8, 9]));
    println!("{} y {}", size_of::<Vec<u8>>(), size_of::<Bytes>());
}
