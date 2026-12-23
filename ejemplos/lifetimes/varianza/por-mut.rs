fn poner<T>(sitio: &mut T, valor: T) {
    *sitio = valor;
}

fn main() {
    let mut saludo: &'static str = "hola";
    {
        let corto = String::from("adiós");
        poner(&mut saludo, &corto);
    }
    println!("{saludo}");
}
