use std::sync::Arc;
use std::thread;

fn main() {
    let nombre = Arc::new("Ada".to_string());
    let otro = Arc::clone(&nombre);
    let hilo = thread::spawn(move || println!("{otro}"));
    println!("{nombre}");
    hilo.join().unwrap();
}
