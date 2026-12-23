struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("se destruye {}", self.0);
    }
}

fn main() {
    let mut a = Aviso("a");
    a.drop();
}
