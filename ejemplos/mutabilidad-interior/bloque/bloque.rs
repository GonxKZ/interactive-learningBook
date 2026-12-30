use std::alloc::{GlobalAlloc, Layout, System};
use std::rc::Rc;
use std::sync::atomic::{AtomicUsize, Ordering};

static RESERVADOS: AtomicUsize = AtomicUsize::new(0);

/// El asignador de siempre, y además apunta cuántos bytes hay reservados.
struct Apuntador;

// SAFETY: todo lo hace `System`; aquí solo se suma y se resta.
unsafe impl GlobalAlloc for Apuntador {
    unsafe fn alloc(&self, pedido: Layout) -> *mut u8 {
        RESERVADOS.fetch_add(pedido.size(), Ordering::Relaxed);
        unsafe { System.alloc(pedido) }
    }

    unsafe fn dealloc(&self, sitio: *mut u8, pedido: Layout) {
        RESERVADOS.fetch_sub(pedido.size(), Ordering::Relaxed);
        unsafe { System.dealloc(sitio, pedido) }
    }
}

#[global_allocator]
static ASIGNADOR: Apuntador = Apuntador;

// region: uso
struct Foto([u8; 1000]);

impl Drop for Foto {
    fn drop(&mut self) {
        println!("se destruye la foto, que empieza por {}", self.0[0]);
    }
}

fn main() {
    println!("antes de empezar");
    let al_empezar = RESERVADOS.load(Ordering::Relaxed);
    let reservados = || RESERVADOS.load(Ordering::Relaxed) - al_empezar;

    let foto = Rc::new(Foto([7; 1000]));
    let debil = Rc::downgrade(&foto);
    println!("con el Rc, {} bytes", reservados());
    drop(foto);
    println!("sin el Rc, {} bytes, ¿se puede ver? {}", reservados(), debil.upgrade().is_some());
    drop(debil);
    println!("sin el Weak, {} bytes", reservados());
}
// endregion: uso
