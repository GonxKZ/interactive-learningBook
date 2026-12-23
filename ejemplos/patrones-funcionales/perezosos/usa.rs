mod contar;
extern crate suma;

fn main() {
    let argumentos: Vec<String> = std::env::args().collect();
    let vueltas: usize = argumentos[2].parse().unwrap();
    let v: Vec<u32> = (0..10_000u32).map(|i| i.wrapping_mul(7919) % 1000).collect();
    let k: Vec<u32> = (0..10_000u32).map(|i| i % 42).collect();
    let mut total = 0;
    let mut peticiones = 0;
    for _ in 0..vueltas {
        (peticiones, total) = contar::mide(|| match argumentos[1].as_str() {
            "indice" => suma::con_indice(&v),
            "cadena" => suma::con_cadena(&v),
            "vectores" => suma::con_vectores(&v),
            "dos-indice" => u64::from(suma::dos_indice(&v, &k)),
            "dos-cadena" => u64::from(suma::dos_cadena(&v, &k)),
            "vecinos-indice" => suma::vecinos_indice(&v) as u64,
            _ => suma::vecinos_cadena(&v) as u64,
        });
    }
    println!("{total} {peticiones}");
}
