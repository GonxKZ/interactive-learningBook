use std::sync::{Barrier, Mutex};
use std::thread;

fn main() {
    let saldo = Mutex::new(100);
    let a_la_vez = Barrier::new(2);
    thread::scope(|ambito| {
        for _ in 0..2 {
            ambito.spawn(|| {
                let hay = *saldo.lock().unwrap();
                a_la_vez.wait();
                if hay >= 80 {
                    *saldo.lock().unwrap() -= 80;
                }
            });
        }
    });
    println!("quedan {}", saldo.lock().unwrap());
}
