use std::sync::{Barrier, Mutex};
use std::thread;

fn main() {
    let (ada, grace) = (Mutex::new(100), Mutex::new(100));
    let a_la_vez = Barrier::new(2);
    thread::scope(|ambito| {
        ambito.spawn(|| {
            let mut de = ada.lock().unwrap();
            a_la_vez.wait();
            let mut hacia = grace.lock().unwrap();
            *de -= 10;
            *hacia += 10;
        });
        ambito.spawn(|| {
            let mut de = grace.lock().unwrap();
            a_la_vez.wait();
            let mut hacia = ada.lock().unwrap();
            *de -= 20;
            *hacia += 20;
        });
    });
    println!("hecho");
}
