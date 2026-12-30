struct Mirando<'a>(&'a String);

impl Drop for Mirando<'_> {
    fn drop(&mut self) {
        println!("adiós");
    }
}

fn main() {
    let vista;
    let texto = String::from("hola");
    vista = Mirando(&texto);
    println!("{}", vista.0);
}
