use std::collections::HashMap;
use std::time::Instant;

fn main() {
    println!("claves   HashMap de Rust, las mismas claves elegidas");
    // Las casillas que usa libstdc++ con cada tamaño.
    for (n, casillas) in [(5_000u64, 5_087u64), (10_000, 10_273), (20_000, 20_753), (40_000, 42_043)] {
        let mut tabla: HashMap<u64, u64> = HashMap::with_capacity(n as usize);
        let antes = Instant::now();
        for i in 1..=n {
            tabla.insert(i * casillas, i);
        }
        let tarda = antes.elapsed();
        println!("{:>6} {:>18.2} ms   ({} dentro)", n, tarda.as_secs_f64() * 1e3, tabla.len());
    }
}
