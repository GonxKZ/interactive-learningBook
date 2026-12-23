use std::error::Error;

fn leer(ruta: &str) -> Result<u32, Box<dyn Error>> {
    let texto = std::fs::read_to_string(ruta)?;
    let nota = texto.trim().parse()?;
    if nota > 10 {
        return Err("la nota se pasa de 10".into());
    }
    Ok(nota)
}

fn main() -> Result<(), Box<dyn Error>> {
    println!("{} bytes", size_of::<Box<dyn Error>>());
    std::fs::write("bien.txt", "7\n")?;
    std::fs::write("mal.txt", "siete\n")?;
    for ruta in ["bien.txt", "mal.txt", "no-existe.txt"] {
        println!("{ruta}: {:?}", leer(ruta));
    }
    Ok(())
}
