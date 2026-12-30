struct Lector<'a> {
    resto: &'a str,
}

fn main() {
    let lector;
    {
        let texto = String::from("hola a todos");
        lector = Lector { resto: &texto };
    }
    println!("{}", lector.resto);
}
