use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};

struct Contador;
static PETICIONES: AtomicUsize = AtomicUsize::new(0);

unsafe impl GlobalAlloc for Contador {
    unsafe fn alloc(&self, forma: Layout) -> *mut u8 {
        PETICIONES.fetch_add(1, Relaxed);
        unsafe { System.alloc(forma) }
    }
    unsafe fn dealloc(&self, p: *mut u8, forma: Layout) {
        unsafe { System.dealloc(p, forma) }
    }
}

#[global_allocator]
static MEMORIA: Contador = Contador;

struct Particula {
    x: i32,
    v: i32,
}

fn main() {
    let antes = PETICIONES.load(Relaxed);
    // region: dos
    let p = Particula { x: 0, v: 3 };
    let con_let = PETICIONES.load(Relaxed);
    let q = Box::new(Particula { x: 0, v: 3 });
    let con_box = PETICIONES.load(Relaxed);
    // endregion
    println!("con let:      {}", con_let - antes);
    println!("con Box::new: {}", con_box - con_let);
    println!("suman {}", p.x + p.v + q.x + q.v);
}
