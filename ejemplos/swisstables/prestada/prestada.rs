use std::collections::HashMap;

fn main() {
    let mut visitas: HashMap<&str, u32> = HashMap::new();
    visitas.insert("portada", 1);
    let portada = &visitas["portada"];
    visitas.insert("indice", 1);
    println!("{portada}");
}
