fn main() {
    let nota = String::from("hola");
    for _ in 0..2 {
        drop(nota);
    }
}
