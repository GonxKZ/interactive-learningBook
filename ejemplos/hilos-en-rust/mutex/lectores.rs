use std::sync::RwLock;

fn main() {
    let tarifas = RwLock::new(vec![100, 250]);
    let una = tarifas.read().unwrap();
    let otra = tarifas.read().unwrap();
    println!("leyendo {} y {}", una[0], otra[1]);
    println!("¿se puede escribir? {}", tarifas.try_write().is_ok());
    drop((una, otra));
    println!("¿y ahora? {}", tarifas.try_write().is_ok());
}
