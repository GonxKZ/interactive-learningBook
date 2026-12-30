use std::thread;

fn main() {
    let datos = vec![7, 8, 9];
    let hilo = thread::spawn(|| println!("{}", datos.len()));
    hilo.join().unwrap();
}
