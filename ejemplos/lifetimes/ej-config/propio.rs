fn leer(texto: &str) -> Vec<(&str, &str)> {
    let mut pares = Vec::new();
    for linea in texto.lines() {
        if let Some(par) = linea.split_once('=') {
            pares.push(par);
        }
    }
    pares
}

struct Config {
    texto: String,
}

impl Config {
    fn cargar(ruta: &str) -> std::io::Result<Config> {
        Ok(Config { texto: std::fs::read_to_string(ruta)? })
    }

    fn pares(&self) -> Vec<(&str, &str)> {
        leer(&self.texto)
    }
}

fn main() -> std::io::Result<()> {
    std::fs::write("ajustes.txt", "idioma=es\nletra=grande")?;
    let config = Config::cargar("ajustes.txt")?;
    println!("{:?}", config.pares());
    Ok(())
}
