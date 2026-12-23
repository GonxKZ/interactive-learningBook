struct Tarea {
    numero: u32,
    texto: String,
}

struct Lista {
    tareas: Vec<Tarea>,
    siguiente: u32,
    elegida: Option<u32>,
}

impl Lista {
    fn anadir(&mut self, texto: &str) -> u32 {
        self.siguiente += 1;
        self.tareas.push(Tarea { numero: self.siguiente, texto: texto.to_string() });
        self.siguiente
    }

    fn la_elegida(&self) -> Option<&Tarea> {
        let numero = self.elegida?;
        self.tareas.iter().find(|tarea| tarea.numero == numero)
    }
}

fn main() {
    let mut lista = Lista { tareas: Vec::new(), siguiente: 0, elegida: None };
    let leer = lista.anadir("leer");
    lista.anadir("escribir");
    lista.elegida = Some(leer);
    println!("{:?}", lista.la_elegida().map(|tarea| &tarea.texto));
    lista.tareas.remove(0);
    println!("{:?}", lista.la_elegida().map(|tarea| &tarea.texto));
}
