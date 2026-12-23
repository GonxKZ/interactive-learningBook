// region: cerrojo
use std::cell::UnsafeCell;
use std::ops::{Deref, DerefMut};
use std::sync::atomic::{AtomicBool, Ordering::{Acquire, Release}};

pub struct Cerrojo<T> {
    ocupado: AtomicBool,
    dato: UnsafeCell<T>,
}

// SAFETY: el dato solo se alcanza con el guardián, y solo hay uno.
unsafe impl<T: Send> Sync for Cerrojo<T> {}

pub struct Guardian<'a, T> {
    cerrojo: &'a Cerrojo<T>,
}

impl<T> Cerrojo<T> {
    pub const fn new(dato: T) -> Self {
        Self { ocupado: AtomicBool::new(false), dato: UnsafeCell::new(dato) }
    }

    pub fn lock(&self) -> Guardian<'_, T> {
        while self.ocupado.swap(true, Acquire) {
            std::hint::spin_loop();
        }
        Guardian { cerrojo: self }
    }
}
// endregion

// Dos hilos con el mismo guardián solo si el dato lo admite.
// SAFETY: compartirlo es compartir `&T`.
unsafe impl<T: Sync> Sync for Guardian<'_, T> {}

// region: guardian
impl<T> Deref for Guardian<'_, T> {
    type Target = T;
    fn deref(&self) -> &T {
        // SAFETY: mientras exista este guardián, el cerrojo es nuestro.
        unsafe { &*self.cerrojo.dato.get() }
    }
}

impl<T> DerefMut for Guardian<'_, T> {
    fn deref_mut(&mut self) -> &mut T {
        // SAFETY: lo mismo, y además `&mut self` es la única referencia.
        unsafe { &mut *self.cerrojo.dato.get() }
    }
}

impl<T> Drop for Guardian<'_, T> {
    fn drop(&mut self) {
        self.cerrojo.ocupado.store(false, Release);
    }
}
// endregion

// region: usarlo
fn main() {
    let puntos = Cerrojo::new(Vec::new());
    std::thread::scope(|s| {
        for hilo in 0..4 {
            let puntos = &puntos;
            s.spawn(move || {
                for i in 0..1000 {
                    puntos.lock().push(hilo * 1000 + i);
                }
            });
        }
    });
    let mut todos = puntos.lock();
    todos.sort();
    println!("{} puntos, del {} al {}", todos.len(), todos[0], todos[3999]);
}
// endregion
