use std::ops::Deref;
use std::ptr::NonNull;
use std::sync::atomic::{AtomicUsize, Ordering, fence};
use std::thread;

struct Caja<T> {
    duenos: AtomicUsize,
    valor: T,
}

struct MiArc<T>(NonNull<Caja<T>>);

// region: promesas
// SAFETY: con dos `MiArc` en dos hilos, los dos leen el valor (`Sync`) y cualquiera puede ser el
// último y destruirlo (`Send`).
unsafe impl<T: Send + Sync> Send for MiArc<T> {}
// SAFETY: con una `&MiArc` se puede clonar, así que compartirlo es lo mismo que mandarlo.
unsafe impl<T: Send + Sync> Sync for MiArc<T> {}
// endregion: promesas

impl<T> MiArc<T> {
    fn nuevo(valor: T) -> Self {
        let caja = Box::new(Caja { duenos: AtomicUsize::new(1), valor });
        MiArc(NonNull::from(Box::leak(caja)))
    }

    fn caja(&self) -> &Caja<T> {
        // SAFETY: mientras exista este `MiArc`, el contador no llega a cero y la caja sigue ahí.
        unsafe { self.0.as_ref() }
    }
}

impl<T> Deref for MiArc<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.caja().valor
    }
}

impl<T> Clone for MiArc<T> {
    fn clone(&self) -> Self {
        if self.caja().duenos.fetch_add(1, Ordering::Relaxed) > usize::MAX / 2 {
            std::process::abort();
        }
        MiArc(self.0)
    }
}

impl<T> Drop for MiArc<T> {
    fn drop(&mut self) {
        if self.caja().duenos.fetch_sub(1, Ordering::Release) == 1 {
            fence(Ordering::Acquire);
            // SAFETY: era el último dueño, y la caja salió de un `Box`.
            drop(unsafe { Box::from_raw(self.0.as_ptr()) });
        }
    }
}

// region: uso
struct Foto {
    lugar: &'static str,
}

impl Drop for Foto {
    fn drop(&mut self) {
        println!("se destruye {}", self.lugar);
    }
}

fn main() {
    let foto = MiArc::nuevo(Foto { lugar: "la playa" });
    let hilos: Vec<_> = (0..4)
        .map(|_| {
            let otra = foto.clone();
            thread::spawn(move || otra.lugar.len())
        })
        .collect();
    let letras: usize = hilos.into_iter().map(|hilo| hilo.join().unwrap()).sum();
    println!("{letras} letras, {} dueño", foto.caja().duenos.load(Ordering::Relaxed));
}
// endregion: uso
