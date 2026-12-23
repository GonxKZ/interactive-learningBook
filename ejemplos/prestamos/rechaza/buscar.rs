use std::collections::HashMap;

// region: buscar
fn buscar_o_crear<'a>(notas: &'a mut HashMap<String, i32>, quien: &str) -> &'a mut i32 {
    match notas.get_mut(quien) {
        Some(nota) => nota,
        None => {
            notas.insert(quien.to_string(), 0);
            notas.get_mut(quien).unwrap()
        }
    }
}
// endregion: buscar

fn main() {
    let mut notas = HashMap::new();
    *buscar_o_crear(&mut notas, "Ada") += 9;
    *buscar_o_crear(&mut notas, "Ada") += 1;
    println!("{}", notas["Ada"]);
}
