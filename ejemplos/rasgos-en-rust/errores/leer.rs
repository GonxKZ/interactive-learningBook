use std::fmt;
use std::num::ParseIntError;

#[derive(Debug)]
enum ErrorDeNota {
    NoEsUnNumero(ParseIntError),
    SePasa(u32),
}

impl From<ParseIntError> for ErrorDeNota {
    fn from(error: ParseIntError) -> Self {
        ErrorDeNota::NoEsUnNumero(error)
    }
}

impl fmt::Display for ErrorDeNota {
    fn fmt(&self, salida: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ErrorDeNota::NoEsUnNumero(error) => write!(salida, "no es un número: {error}"),
            ErrorDeNota::SePasa(nota) => write!(salida, "un {nota} se pasa de 10"),
        }
    }
}

impl std::error::Error for ErrorDeNota {}

fn leer(texto: &str) -> Result<u32, ErrorDeNota> {
    let nota = texto.parse::<u32>()?;
    if nota > 10 {
        return Err(ErrorDeNota::SePasa(nota));
    }
    Ok(nota)
}

fn main() {
    for texto in ["7", "siete", "70"] {
        match leer(texto) {
            Ok(nota) => println!("{nota}"),
            Err(error) => println!("{error}"),
        }
    }
}
