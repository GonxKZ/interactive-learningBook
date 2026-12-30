use std::thread;

#[derive(Clone, PartialEq)]
struct Particula {
    x: f32,
    vx: f32,
}

// region: avanzar
fn avanzar(trozo: &mut [Particula], dt: f32) {
    for p in trozo {
        p.x += p.vx * dt;
        if p.x < 0.0 || p.x > 1.0 {
            p.vx = -p.vx;
        }
    }
}

fn avanzar_entre(todas: &mut [Particula], hilos: usize, dt: f32) {
    let cuantas = todas.len().div_ceil(hilos);
    thread::scope(|ambito| {
        for trozo in todas.chunks_mut(cuantas) {
            ambito.spawn(move || avanzar(trozo, dt));
        }
    });
}
// endregion: avanzar

fn main() {
    let mut unas: Vec<_> =
        (0..100_000).map(|i| Particula { x: i as f32 / 100_000.0, vx: (i % 7) as f32 - 3.0 }).collect();
    let mut otras = unas.clone();
    for _ in 0..100 {
        avanzar(&mut unas, 0.01);
        avanzar_entre(&mut otras, 8, 0.01);
    }
    println!("¿ha salido lo mismo? {}", unas == otras);
    println!("la primera está en {}", otras[0].x);
}
