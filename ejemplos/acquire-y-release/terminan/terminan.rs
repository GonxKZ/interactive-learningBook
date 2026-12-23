use std::sync::atomic::{AtomicU32, AtomicUsize};
use std::sync::atomic::Ordering::{Acquire, Relaxed, Release};
use std::thread;

const HILOS: usize = 4;
static PARTE: [AtomicU32; HILOS] = [const { AtomicU32::new(0) }; HILOS];
static HECHOS: AtomicUsize = AtomicUsize::new(0);

fn trabaja(yo: usize) {
    let suma = (yo as u32..1000).step_by(HILOS).sum();
    PARTE[yo].store(suma, Relaxed);
    HECHOS.fetch_add(1, Release);
}

fn main() {
    thread::scope(|hilos| {
        for yo in 0..HILOS {
            hilos.spawn(move || trabaja(yo));
        }
        while HECHOS.load(Acquire) < HILOS {}
        let total: u32 = PARTE.iter().map(|p| p.load(Relaxed)).sum();
        println!("{total}");
    });
}
