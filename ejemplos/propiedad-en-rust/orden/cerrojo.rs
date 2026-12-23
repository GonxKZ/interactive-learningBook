use std::sync::Mutex;

fn main() {
    let saldo = Mutex::new(100);
    let _ = saldo.lock();
    println!("con el cerrojo echado, o eso parece");
}
