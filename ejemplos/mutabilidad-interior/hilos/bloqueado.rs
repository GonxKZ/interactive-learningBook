use std::sync::Mutex;

fn main() {
    let cerrojo = Mutex::new(1);
    let _uno = cerrojo.lock().unwrap();
    println!("lo tengo");
    let _otro = cerrojo.lock().unwrap();
    println!("lo tengo dos veces");
}
