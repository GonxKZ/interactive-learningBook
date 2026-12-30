struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("se destruye {}", self.0);
    }
}

fn main() {
    let a = Aviso("a");
    let _b = Aviso("b");
    std::mem::forget(a);
    println!("última línea");
}
