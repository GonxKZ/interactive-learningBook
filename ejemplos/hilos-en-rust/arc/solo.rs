use std::sync::Arc;
use std::thread;

fn main() {
    let total = Arc::new(0);
    let otro = Arc::clone(&total);
    thread::spawn(move || *otro += 1).join().unwrap();
    println!("{total}");
}
