fn usar<T: 'static>(_cosa: T) {}

fn main() {
    let texto = String::from("un texto del montón");
    usar(&texto);
}
