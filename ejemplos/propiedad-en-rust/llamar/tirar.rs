struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("se destruye {}", self.0);
    }
}

fn tirar<T>(_valor: T) {}

fn main() {
    let a = Aviso("a");
    tirar(a);
    println!("última línea");
}
