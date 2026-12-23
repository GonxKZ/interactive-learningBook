use std::thread;

fn main() {
    let mut datos = vec![7, 8, 9];
    thread::scope(|ambito| {
        for dato in &mut datos {
            let hilo = ambito.spawn(move || *dato *= 2);
            std::mem::forget(hilo);
        }
    });
    println!("{datos:?}");
}
