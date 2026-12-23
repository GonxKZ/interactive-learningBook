use std::thread;

fn suavizar(alturas: &mut [f32]) {
    let copia = &*alturas;
    thread::scope(|ambito| {
        for (n, trozo) in alturas.chunks_mut(4).enumerate() {
            ambito.spawn(move || {
                for (i, altura) in trozo.iter_mut().enumerate() {
                    *altura = (*altura + copia[(4 * n + i + 1) % copia.len()]) / 2.0;
                }
            });
        }
    });
}

fn main() {
    suavizar(&mut [1.0; 16]);
}
