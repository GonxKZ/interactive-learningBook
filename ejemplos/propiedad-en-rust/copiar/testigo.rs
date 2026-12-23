//! Pide y libera memoria como siempre, y además lo escribe.
use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicBool, Ordering::Relaxed};

struct Testigo;
static MIRANDO: AtomicBool = AtomicBool::new(false);

unsafe impl GlobalAlloc for Testigo {
    unsafe fn alloc(&self, trozo: Layout) -> *mut u8 {
        if MIRANDO.load(Relaxed) {
            println!("    [pide {} bytes]", trozo.size());
        }
        unsafe { System.alloc(trozo) }
    }
    unsafe fn dealloc(&self, p: *mut u8, trozo: Layout) {
        if MIRANDO.load(Relaxed) {
            println!("    [libera {} bytes]", trozo.size());
        }
        unsafe { System.dealloc(p, trozo) }
    }
}

#[global_allocator]
static ASIGNADOR: Testigo = Testigo;

pub fn mira() {
    println!("empieza"); // lo que pide println! la primera vez no interesa
    MIRANDO.store(true, Relaxed);
}

pub fn deja() {
    MIRANDO.store(false, Relaxed);
}
