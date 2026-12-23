use std::cell::Cell;

fn poner<'a>(sitio: &Cell<&'a str>, valor: &'a str) {
    sitio.set(valor);
}

fn main() {
    let saludo: Cell<&'static str> = Cell::new("hola");
    {
        let corto = String::from("adiós");
        poner(&saludo, &corto);
    }
    println!("{}", saludo.get());
}
