use std::fmt;

// region: clave
#[derive(Debug)]
struct Clave(String);

impl fmt::Display for Clave {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "********")
    }
}

#[derive(Debug)]
struct Sesion {
    usuario: &'static str,
    clave: Clave,
}
// endregion

fn main() {
    // region: usa
    let s = Sesion { usuario: "ana", clave: Clave("tejado7".into()) };
    println!("{} entra con {}: {}", s.usuario, s.clave, s.clave.0 == "tejado7");
    println!("{s:?}");
    // endregion
}
