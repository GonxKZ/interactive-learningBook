use std::hash::{BuildHasher, BuildHasherDefault, DefaultHasher, RandomState};

// region: comparar
fn mismo_hash<S: BuildHasher>(una: S, otra: S) -> &'static str {
    if una.hash_one(12_345u64) == otra.hash_one(12_345u64) { "el mismo hash" } else { "hashes distintos" }
}

fn main() {
    // Lo que usa un HashMap si no se dice nada.
    println!("dos tablas corrientes:  {}", mismo_hash(RandomState::new(), RandomState::new()));

    // El mismo algoritmo, con una semilla fija.
    type SinSemilla = BuildHasherDefault<DefaultHasher>;
    println!("dos tablas sin semilla: {}", mismo_hash(SinSemilla::default(), SinSemilla::default()));
}
// endregion
