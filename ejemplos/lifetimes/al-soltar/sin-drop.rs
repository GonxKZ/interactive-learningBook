struct Mirando<'a>(&'a String);

fn main() {
    let vista;
    let texto = String::from("hola");
    vista = Mirando(&texto);
    println!("{}", vista.0);
}
