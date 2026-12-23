use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let palabras = Arc::new(vec!["sol", "luna", "mar", "estrella", "pan", "chocolate"]);
    let larga = Arc::new(Mutex::new(""));
    let mut hilos = vec![];
    for n in 0..2 {
        let palabras = Arc::clone(&palabras);
        let larga = Arc::clone(&larga);
        hilos.push(thread::spawn(move || {
            for &palabra in &palabras[n * 3..n * 3 + 3] {
                let mut dentro = larga.lock().unwrap();
                if palabra.len() > dentro.len() {
                    *dentro = palabra;
                }
            }
        }));
    }
    for hilo in hilos {
        hilo.join().unwrap();
    }
    println!("{}", larga.lock().unwrap());
}
