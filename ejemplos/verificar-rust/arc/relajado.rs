use std::ptr::NonNull;
use std::sync::atomic::{AtomicUsize, Ordering, fence};
use std::thread;

struct Caja {
    duenos: AtomicUsize,
    valor: u32,
}

struct MiArc(NonNull<Caja>);

// SAFETY: el valor es un `u32`, que se puede leer y destruir desde cualquier hilo.
unsafe impl Send for MiArc {}

impl MiArc {
    fn nuevo(valor: u32) -> Self {
        let caja = Box::new(Caja { duenos: AtomicUsize::new(1), valor });
        MiArc(NonNull::from(Box::leak(caja)))
    }

    fn duenos(&self) -> &AtomicUsize {
        // SAFETY: mientras exista este `MiArc`, la caja sigue ahí.
        unsafe { &(*self.0.as_ptr()).duenos }
    }

    fn valor(&self) -> &u32 {
        // SAFETY: lo mismo, y mientras haya más de un dueño nadie escribe en él.
        unsafe { &(*self.0.as_ptr()).valor }
    }

    // region: unico
    fn si_es_el_unico(&mut self) -> Option<&mut u32> {
        if self.duenos().load(Ordering::Relaxed) == 1 {
            // SAFETY: no hay otro dueño, así que nadie más puede leer el valor.
            Some(unsafe { &mut (*self.0.as_ptr()).valor })
        } else {
            None
        }
    }
    // endregion
}

impl Clone for MiArc {
    fn clone(&self) -> Self {
        self.duenos().fetch_add(1, Ordering::Relaxed);
        MiArc(self.0)
    }
}

impl Drop for MiArc {
    fn drop(&mut self) {
        if self.duenos().fetch_sub(1, Ordering::Release) == 1 {
            fence(Ordering::Acquire);
            // SAFETY: era el último dueño, y la caja salió de un `Box`.
            drop(unsafe { Box::from_raw(self.0.as_ptr()) });
        }
    }
}
// region: uso
fn main() {
    let mut uno = MiArc::nuevo(0);
    let otro = uno.clone();
    let hilo = thread::spawn(move || println!("el hilo lee {}", otro.valor()));
    loop {
        if let Some(valor) = uno.si_es_el_unico() {
            *valor = 1;
            break;
        }
        thread::yield_now();
    }
    hilo.join().unwrap();
    println!("al final hay {}", uno.valor());
}
// endregion
