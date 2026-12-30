use std::collections::HashMap;

fn main() {
    let mut notas = HashMap::from([("Ada", 9)]);
    match notas.get_mut("Grace") {
        Some(nota) => *nota += 1,
        None => {
            notas.insert("Grace", 0);
        }
    }
    println!("{}", notas.len());
}
