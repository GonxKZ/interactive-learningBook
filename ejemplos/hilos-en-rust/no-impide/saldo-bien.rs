use std::sync::Mutex;
use std::thread;

fn main() {
    let saldo = Mutex::new(100);
    thread::scope(|ambito| {
        for _ in 0..2 {
            ambito.spawn(|| {
                let mut dentro = saldo.lock().unwrap();
                if *dentro >= 80 {
                    *dentro -= 80;
                }
            });
        }
    });
    println!("quedan {}", saldo.lock().unwrap());
}
