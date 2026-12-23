use std::io;
use std::num::ParseIntError;

#[derive(Debug)]
enum ErrorDeSuma {
    Archivo(io::Error),
    Numero(ParseIntError),
}

// region: conversiones
impl From<io::Error> for ErrorDeSuma {
    fn from(error: io::Error) -> Self {
        ErrorDeSuma::Archivo(error)
    }
}

impl From<ParseIntError> for ErrorDeSuma {
    fn from(error: ParseIntError) -> Self {
        ErrorDeSuma::Numero(error)
    }
}
// endregion: conversiones

fn sumar(ruta: &str) -> Result<i32, ErrorDeSuma> {
    let texto = std::fs::read_to_string(ruta)?;
    let mut suma = 0;
    for linea in texto.lines() {
        suma += linea.parse::<i32>()?;
    }
    Ok(suma)
}

fn main() {
    std::fs::write("bien.txt", "7\n8\n").unwrap();
    std::fs::write("mal.txt", "7\nocho\n").unwrap();
    for ruta in ["bien.txt", "mal.txt", "no-existe.txt"] {
        println!("{ruta}: {:?}", sumar(ruta));
    }
}
