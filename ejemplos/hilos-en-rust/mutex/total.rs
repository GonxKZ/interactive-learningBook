use std::sync::Mutex;
use std::thread;

fn main() {
    let total = Mutex::new(0);
    thread::scope(|ambito| {
        for _ in 0..4 {
            ambito.spawn(|| {
                for _ in 0..1_000_000 {
                    let mut dentro = total.lock().unwrap();
                    *dentro += 1;
                }
            });
        }
    });
    println!("{}", total.into_inner().unwrap());
}
