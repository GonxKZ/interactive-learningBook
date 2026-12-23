use std::cell::UnsafeCell;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;

/// Un sitio para un mensaje y un aviso de que ya está.
struct Hueco<T> {
    mensaje: UnsafeCell<Option<T>>,
    listo: AtomicBool,
}

// region: promesa
// SAFETY: antes de `listo` solo toca el mensaje quien envía, y después, solo quien recibe. El valor
// pasa de un hilo a otro, y por eso hace falta que `T` sea `Send`.
unsafe impl<T: Send> Sync for Hueco<T> {}
// endregion: promesa

struct Emisor<T>(Arc<Hueco<T>>);
struct Receptor<T>(Arc<Hueco<T>>);

fn canal<T>() -> (Emisor<T>, Receptor<T>) {
    let hueco = Arc::new(Hueco { mensaje: UnsafeCell::new(None), listo: AtomicBool::new(false) });
    (Emisor(Arc::clone(&hueco)), Receptor(hueco))
}

impl<T> Emisor<T> {
    fn enviar(self, mensaje: T) {
        // SAFETY: hay un solo emisor y se gasta al enviar. Quien recibe no mira hasta ver `listo`.
        unsafe { *self.0.mensaje.get() = Some(mensaje) };
    }
}

impl<T> Drop for Emisor<T> {
    /// Avisa al irse, haya enviado algo o no.
    fn drop(&mut self) {
        self.0.listo.store(true, Ordering::Release);
    }
}

impl<T> Receptor<T> {
    fn recibir(self) -> Option<T> {
        while !self.0.listo.load(Ordering::Acquire) {
            thread::yield_now();
        }
        // SAFETY: el mensaje está entero, o no lo hay. El emisor ya no lo toca y hay un solo receptor.
        unsafe { (*self.0.mensaje.get()).take() }
    }
}

// region: uso
fn main() {
    let (emisor, receptor) = canal();
    let nombre = std::rc::Rc::new("Ada");
    thread::spawn(move || println!("{:?}", receptor.recibir()));
    emisor.enviar(std::rc::Rc::clone(&nombre));
    println!("{nombre}");
}
// endregion: uso
