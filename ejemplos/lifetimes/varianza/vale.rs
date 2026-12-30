fn comparar<'a>(a: &'a str, b: &'a str) -> bool {
    a == b
}

fn main() {
    let fijo: &'static str = "hola";
    {
        let corto = String::from("hola");
        println!("{}", comparar(fijo, &corto));
    }
    let caja: Box<&'static str> = Box::new(fijo);
    let corto = String::from("adiós");
    let mut otra = Box::new(corto.as_str());
    println!("{otra}");
    otra = caja;
    println!("{otra}");
}
