use std::cell::{Cell, OnceCell, RefCell};
use std::sync::atomic::AtomicU32;
use std::sync::{Mutex, OnceLock, RwLock};

fn main() {
    println!("u32       {:2}", size_of::<u32>());
    println!("Cell      {:2}", size_of::<Cell<u32>>());
    println!("RefCell   {:2}", size_of::<RefCell<u32>>());
    println!("OnceCell  {:2}", size_of::<OnceCell<u32>>());
    println!("AtomicU32 {:2}", size_of::<AtomicU32>());
    println!("Mutex     {:2}", size_of::<Mutex<u32>>());
    println!("RwLock    {:2}", size_of::<RwLock<u32>>());
    println!("OnceLock  {:2}", size_of::<OnceLock<u32>>());
}
