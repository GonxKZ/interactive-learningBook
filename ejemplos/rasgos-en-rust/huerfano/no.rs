use std::fmt;

impl fmt::Display for Vec<u8> {
    fn fmt(&self, salida: &mut fmt::Formatter) -> fmt::Result {
        write!(salida, "{} bytes", self.len())
    }
}

fn main() {
    println!("{}", vec![7_u8, 8, 9]);
}
