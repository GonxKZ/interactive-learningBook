use std::error::Error;
use std::io;
use std::num::ParseIntError;

fn leer(ruta: &str) -> Result<u32, Box<dyn Error>> {
    let texto = std::fs::read_to_string(ruta)?;
    Ok(texto.trim().parse()?)
}

fn main() {
    std::fs::write("mal.txt", "siete\n").unwrap();
    for ruta in ["mal.txt", "no-existe.txt"] {
        let Err(error) = leer(ruta) else { continue };
        if error.is::<io::Error>() {
            println!("{ruta}: es cosa del archivo");
        } else if let Some(numero) = error.downcast_ref::<ParseIntError>() {
            println!("{ruta}: el número está mal, {:?}", numero.kind());
        }
    }
}
