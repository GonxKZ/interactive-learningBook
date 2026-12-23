struct Mio<T>(Vec<T>);

impl<T> Drop for Mio<T> {
    fn drop(&mut self) {}
}

fn main() {
    let lista;
    let texto = String::from("hola");
    lista = Mio(vec![&texto]);
    println!("{}", lista.0.len());
}
