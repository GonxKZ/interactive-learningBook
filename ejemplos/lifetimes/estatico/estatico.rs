struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("adiós, {}", self.0);
    }
}

fn usar<T: 'static>(_cosa: T) {
    println!("dentro de usar");
}

fn main() {
    let texto: &'static str = "está en el ejecutable";
    println!("{texto}");
    usar(Aviso("aviso"));
    usar(String::from("un texto del montón"));
    println!("fin de main");
}
