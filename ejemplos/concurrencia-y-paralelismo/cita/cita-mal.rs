use std::sync::mpsc::sync_channel;

fn main() {
    let (manda, recibe) = sync_channel::<String>(1);
    let mensaje = String::from("hola");
    manda.send(mensaje).unwrap();
    println!("{mensaje}");
    println!("{}", recibe.recv().unwrap());
}
