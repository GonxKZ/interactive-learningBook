use std::cell::Cell;
use std::thread;

fn main() {
    let cuenta = Cell::new(0);
    thread::scope(|s| {
        s.spawn(|| cuenta.set(cuenta.get() + 1));
        s.spawn(|| cuenta.set(cuenta.get() + 1));
    });
    println!("{}", cuenta.get());
}
