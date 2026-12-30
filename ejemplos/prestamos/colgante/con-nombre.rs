fn saludo<'a>() -> &'a String {
    let texto = String::from("hola");
    &texto
}

fn main() {
    println!("{}", saludo());
}
