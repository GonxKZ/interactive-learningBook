use std::cell::RefCell;
use std::sync::Arc;
use std::thread;

fn main() {
    let total = Arc::new(RefCell::new(0));
    let otro = Arc::clone(&total);
    thread::spawn(move || *otro.borrow_mut() += 1).join().unwrap();
    println!("{}", total.borrow());
}
