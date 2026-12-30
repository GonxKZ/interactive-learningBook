struct Agenda {
    nombres: Vec<String>,
}

impl Agenda {
    fn buscar<'a>(&'a self, clave: &'a str) -> &'a str {
        for nombre in &self.nombres {
            if nombre.starts_with(clave) {
                return nombre;
            }
        }
        clave
    }
}

fn main() {
    let agenda = Agenda { nombres: vec![String::from("Ada Lovelace")] };
    println!("{}", agenda.buscar("Ada"));
}
