#[derive(Debug)]
struct ErrorDeNota;

fn leer(texto: &str) -> Result<u32, ErrorDeNota> {
    let nota = texto.parse::<u32>()?;
    Ok(nota)
}

fn main() {
    println!("{:?}", leer("7"));
}
