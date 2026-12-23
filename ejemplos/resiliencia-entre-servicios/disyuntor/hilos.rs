//! Ocho hilos llaman cuando acaba de cumplirse la pausa.

mod disyuntor;
use disyuntor::{Disyuntor, Estado};
use std::sync::Barrier;
use std::sync::atomic::{AtomicU32, Ordering};
use std::thread;

const HILOS: usize = 8;

// region: a-la-vez
/// Cuántos pasan si todos preguntan antes de que nadie tenga respuesta.
fn pasan(pregunta: impl Fn(&Disyuntor) -> bool + Sync) -> u32 {
    let d = Disyuntor::nuevo(1, 5_000);
    d.sale_mal(0);
    let (a_la_vez, pasan) = (Barrier::new(HILOS), AtomicU32::new(0));
    thread::scope(|s| {
        for _ in 0..HILOS {
            s.spawn(|| {
                a_la_vez.wait();
                if pregunta(&d) {
                    pasan.fetch_add(1, Ordering::Relaxed);
                }
            });
        }
    });
    pasan.into_inner()
}
// endregion

fn main() {
    let mirando = pasan(|d| d.estado(5_000) != Estado::Abierto);
    let cambiando = pasan(|d| d.deja_pasar(5_000));
    println!("mirando el estado, pasan {mirando} de {HILOS}");
    println!("cambiando la hora, pasa {cambiando}");

    let d = Disyuntor::nuevo(1, 5_000);
    d.sale_mal(0);
    assert!(d.deja_pasar(5_000) && !d.deja_pasar(5_001));
    d.sale_bien(5_000); // le han contestado, y pasan todos otra vez
    assert!((0..8).all(|_| d.deja_pasar(5_002)));

    d.sale_mal(6_000);
    d.sale_bien(5_500); // salió antes del fallo y ha tardado mucho
    println!("tras contestar una vieja, está {:?}", d.estado(6_001));
}
