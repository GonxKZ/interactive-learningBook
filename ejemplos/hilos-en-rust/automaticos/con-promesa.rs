use std::thread;

struct Imagen {
    puntos: *mut u8,
    cuantos: usize,
}

impl Imagen {
    fn nueva(cuantos: usize) -> Imagen {
        let caja: Box<[u8]> = vec![7; cuantos].into_boxed_slice();
        Imagen { puntos: Box::into_raw(caja).cast(), cuantos }
    }

    fn puntos(&self) -> &[u8] {
        // SAFETY: `puntos` y `cuantos` salieron de una caja que sigue viva mientras viva la imagen.
        unsafe { std::slice::from_raw_parts(self.puntos, self.cuantos) }
    }
}

impl Drop for Imagen {
    fn drop(&mut self) {
        // SAFETY: `puntos` y `cuantos` salieron de esa caja, y nadie más la tiene.
        drop(unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(self.puntos, self.cuantos)) });
    }
}

// region: promesa
// SAFETY: `puntos` es solo de esta imagen, y se libera con ella. Mandarla a otro hilo es mandar un
// `Box<[u8]>`.
unsafe impl Send for Imagen {}
// endregion: promesa

// region: uso
fn main() {
    let imagen = Imagen::nueva(1000);
    let hilo = thread::spawn(move || imagen.puntos().iter().map(|&punto| punto as u32).sum::<u32>());
    println!("suman {}", hilo.join().unwrap());
}
// endregion: uso
