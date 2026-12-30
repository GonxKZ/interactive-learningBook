use std::collections::HashSet;
use std::hash::{BuildHasher, RandomState};

fn mezclar(k: u64) -> u64 {
    let k = k.wrapping_mul(0xb7d3_5a1e_9c46_f02b);
    k ^ (k >> 32)
}

// region: contar
/// En cuántos grupos de una tabla de 65 536 casillas caen las claves.
fn grupos(claves: &[u64], hash: impl Fn(u64) -> u64) -> usize {
    claves.iter().map(|&k| (hash(k) >> 7) % 4096).collect::<HashSet<_>>().len()
}
// endregion

fn main() {
    // region: claves
    // Solo cambian los trece bits de arriba.
    let claves: Vec<u64> = (0..8192).map(|i| i << 51).collect();
    // endregion

    println!("8192 claves, 4096 grupos. Grupos en los que caen, con tres semillas:");
    println!("mezclar(k) ^ semilla   mezclar(k ^ semilla)   RandomState de Rust");
    for _ in 0..3 {
        let rust = RandomState::new();
        let semilla = rust.hash_one("una semilla cualquiera");
        println!(
            "{:>20} {:>22} {:>21}",
            grupos(&claves, |k| mezclar(k) ^ semilla),
            grupos(&claves, |k| mezclar(k ^ semilla)),
            grupos(&claves, |k| rust.hash_one(k)),
        );
    }
}
