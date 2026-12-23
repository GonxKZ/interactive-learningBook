fn llamar<'a>(texto: &'a str, f: fn(&'a str)) {
    f(texto);
}

fn cualquiera(texto: &str) {
    println!("{texto}");
}

fn solo_fijos(texto: &'static str) {
    println!("{texto}");
}

fn main() {
    let corto = String::from("adiós");
    llamar("hola", solo_fijos);
    llamar(&corto, cualquiera);
    llamar(&corto, solo_fijos);
}
