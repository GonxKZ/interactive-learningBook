use std::thread;

fn main() {
    let notas = vec![7, 8, 9];
    let hilo = thread::spawn(|| println!("{}", notas.len()));
    hilo.join().unwrap();
}
