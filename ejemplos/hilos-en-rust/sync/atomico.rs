use std::sync::atomic::{AtomicU32, Ordering};
use std::thread;

fn main() {
    let total = AtomicU32::new(0);
    thread::scope(|ambito| {
        for _ in 0..4 {
            ambito.spawn(|| {
                for _ in 0..1_000_000 {
                    total.fetch_add(1, Ordering::Relaxed);
                }
            });
        }
    });
    println!("{}", total.into_inner());
}
