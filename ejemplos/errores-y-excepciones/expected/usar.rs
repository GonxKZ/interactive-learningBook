#[derive(Debug)]
enum Fallo {
    Vacio,
    NoEsUnNumero,
    NoVale,
}

fn a_numero(letras: &str) -> Result<u32, Fallo> {
    if letras.is_empty() {
        return Err(Fallo::Vacio);
    }
    letras.parse().map_err(|_| Fallo::NoEsUnNumero)
}

fn comprobar(puerto: u32) -> Result<u32, Fallo> {
    if (1024..=65535).contains(&puerto) { Ok(puerto) } else { Err(Fallo::NoVale) }
}

// region: interrogacion
fn direccion(letras: &str) -> Result<String, Fallo> {
    let puerto = comprobar(a_numero(letras)?)?;
    Ok(format!("localhost:{puerto}"))
}
// endregion

fn main() {
    for letras in ["9000", "", "80a80", "22"] {
        println!("«{letras}»  {:?}", direccion(letras));
    }
}
