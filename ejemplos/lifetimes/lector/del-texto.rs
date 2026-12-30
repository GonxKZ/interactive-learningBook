struct Lector<'a> {
    resto: &'a str,
}

impl<'a> Lector<'a> {
    fn palabra(&mut self) -> &'a str {
        let fin = self.resto.find(' ').unwrap_or(self.resto.len());
        let palabra = &self.resto[..fin];
        self.resto = self.resto[fin..].trim_start();
        palabra
    }
}

fn main() {
    let texto = String::from("hola a todos");
    let mut lector = Lector { resto: &texto };
    let una = lector.palabra();
    let otra = lector.palabra();
    println!("{una}, {otra}");
}
