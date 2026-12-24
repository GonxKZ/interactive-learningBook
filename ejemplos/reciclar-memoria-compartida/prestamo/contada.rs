use std::sync::{Arc, RwLock};

struct Tarifas {
    cafe: i64,
    tostada: i64,
    desayuno: i64,
}

fn nueva(subida: i64) -> Tarifas {
    let (cafe, tostada) = (130 + subida % 50, 170 + subida % 30);
    Tarifas { cafe, tostada, desayuno: cafe + tostada }
}

fn main() {
    // region: contada
    let vigente = RwLock::new(Arc::new(nueva(0)));
    let mal = std::thread::scope(|s| {
        let caja = s.spawn(|| {
            let mut mal = 0;
            for _ in 0..1_000_000 {
                let t: Arc<Tarifas> = vigente.read().unwrap().clone();
                if t.cafe + t.tostada != t.desayuno {
                    mal += 1;
                }
            }
            mal
        });
        for k in 1..=100_000 {
            *vigente.write().unwrap() = Arc::new(nueva(k));
        }
        caja.join().unwrap()
    });
    // endregion
    println!("notas que no suman: {mal}");
}
