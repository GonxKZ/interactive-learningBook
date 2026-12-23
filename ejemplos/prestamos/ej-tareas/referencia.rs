struct Lista<'a> {
    tareas: Vec<String>,
    elegida: Option<&'a String>,
}

fn main() {
    let mut lista = Lista { tareas: vec![String::from("leer")], elegida: None };
    lista.elegida = Some(&lista.tareas[0]);
    lista.tareas.push(String::from("escribir"));
    println!("{:?}", lista.elegida);
}
