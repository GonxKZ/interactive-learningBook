use std::cell::Cell;
use std::thread;

fn main() {
    let total = Cell::new(0);
    thread::scope(|ambito| {
        for _ in 0..4 {
            ambito.spawn(|| total.set(total.get() + 1));
        }
    });
    println!("{}", total.get());
}
