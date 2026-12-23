struct Config<'a> {
    texto: &'a str,
}

impl<'a> Config<'a> {
    fn valor(&'a self, clave: &str) -> Option<&'a str> {
        for linea in self.texto.lines() {
            if let Some((nombre, valor)) = linea.split_once('=')
                && nombre == clave
            {
                return Some(valor);
            }
        }
        None
    }
}

fn main() {
    let texto = String::from("idioma=es\nletra=grande");
    let idioma;
    {
        let config = Config { texto: &texto };
        let clave = String::from("idioma");
        idioma = config.valor(&clave);
    }
    println!("{idioma:?}");
}
