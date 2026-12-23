use std::thread;

fn main() {
    let mut cuenta = 0;
    thread::scope(|ambito| {
        ambito.spawn(|| cuenta += 1);
        ambito.spawn(|| cuenta += 1);
    });
    println!("{cuenta}");
}
