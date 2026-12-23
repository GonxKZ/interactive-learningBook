use std::collections::{HashMap, HashSet};

// region: sumar
fn suma() -> f32 {
    let mut pesos: HashMap<u32, f32> = HashMap::new();
    for k in 1..=10_000 {
        pesos.insert(k, 1.0 / k as f32);
    }
    pesos.values().sum()
}
// endregion

fn main() {
    let sumas: Vec<f32> = (0..100).map(|_| suma()).collect();
    let distintas: HashSet<u32> = sumas.iter().map(|s| s.to_bits()).collect();
    let menor = sumas.iter().copied().fold(f32::INFINITY, f32::min);
    let mayor = sumas.iter().copied().fold(0.0, f32::max);
    println!("cien tablas con los mismos diez mil números");
    println!("sumas distintas: {}", distintas.len());
    println!("de {menor} a {mayor}");
}
