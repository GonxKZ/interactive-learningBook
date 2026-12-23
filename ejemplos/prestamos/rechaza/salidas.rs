use std::collections::HashMap;

// region: dos-veces
fn mirando_antes<'a>(notas: &'a mut HashMap<String, i32>, quien: &str) -> &'a mut i32 {
    if !notas.contains_key(quien) {
        notas.insert(quien.to_string(), 0);
    }
    notas.get_mut(quien).unwrap()
}
// endregion: dos-veces

// region: entrada
fn con_entrada<'a>(notas: &'a mut HashMap<String, i32>, quien: &str) -> &'a mut i32 {
    notas.entry(quien.to_string()).or_insert(0)
}
// endregion: entrada

fn main() {
    let mut notas = HashMap::new();
    *mirando_antes(&mut notas, "Ada") += 9;
    *con_entrada(&mut notas, "Ada") += 1;
    *con_entrada(&mut notas, "Grace") += 8;
    println!("{} y {}", notas["Ada"], notas["Grace"]);
}
