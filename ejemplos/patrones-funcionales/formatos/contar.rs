//! Cuenta lo que se le pide a la memoria.
use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};

pub static PETICIONES: AtomicUsize = AtomicUsize::new(0);

struct Contador;

// SAFETY: todo lo hace `System`. Aquí solo se suma.
unsafe impl GlobalAlloc for Contador {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        PETICIONES.fetch_add(1, Relaxed);
        unsafe { System.alloc(l) }
    }
    unsafe fn dealloc(&self, p: *mut u8, l: Layout) {
        unsafe { System.dealloc(p, l) }
    }
    unsafe fn realloc(&self, p: *mut u8, l: Layout, nuevo: usize) -> *mut u8 {
        PETICIONES.fetch_add(1, Relaxed);
        unsafe { System.realloc(p, l, nuevo) }
    }
}

#[global_allocator]
static CONTADOR: Contador = Contador;

/// Cuántas peticiones hace `f`, y lo que devuelve.
pub fn mide<T>(f: impl FnOnce() -> T) -> (usize, T) {
    let antes = PETICIONES.load(Relaxed);
    let sale = f();
    (PETICIONES.load(Relaxed) - antes, sale)
}
