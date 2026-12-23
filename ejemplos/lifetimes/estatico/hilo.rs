use std::thread;

fn main() {
    let notas = vec![7, 8, 9];
    let vista = &notas;
    let hilo = thread::spawn(move || println!("{}", vista.len()));
    hilo.join().unwrap();
}
