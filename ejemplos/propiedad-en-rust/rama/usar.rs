fn main() {
    let nota = String::from("hola");
    if std::env::args().count() > 1 {
        drop(nota);
    }
    println!("{nota}");
}
