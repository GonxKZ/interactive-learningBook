struct Lista {
    tareas: Vec<String>,
    elegida: Option<usize>,
}

impl Lista {
    fn la_elegida(&self) -> Option<&String> {
        self.tareas.get(self.elegida?)
    }
}

fn main() {
    let mut lista = Lista { tareas: vec![String::from("leer")], elegida: None };
    lista.elegida = Some(0);
    lista.tareas.push(String::from("escribir"));
    println!("{:?}", lista.la_elegida());
    lista.tareas.remove(0);
    println!("{:?}", lista.la_elegida());
}
