use std::rc::Rc;
use std::thread;

fn main() {
    let nombre = Rc::new("Ada".to_string());
    let otro = Rc::clone(&nombre);
    let hilo = thread::spawn(move || println!("{otro}"));
    println!("{nombre}");
    hilo.join().unwrap();
}
