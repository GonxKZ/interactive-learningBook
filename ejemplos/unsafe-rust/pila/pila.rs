// region: pila
mod pila {
    use std::mem::MaybeUninit;

    /// Una pila con sitio para `N` elementos, sin memoria del montón.
    pub struct Pila<T, const N: usize> {
        sitio: [MaybeUninit<T>; N],
        /// Los `cuantos` primeros están escritos. De los demás no se sabe nada.
        cuantos: usize,
    }

    impl<T, const N: usize> Pila<T, N> {
        pub fn nueva() -> Self {
            Pila { sitio: [const { MaybeUninit::uninit() }; N], cuantos: 0 }
        }

        /// Lo pone encima, o lo devuelve si no cabe.
        pub fn pon(&mut self, uno: T) -> Result<(), T> {
            if self.cuantos == N {
                return Err(uno);
            }
            self.sitio[self.cuantos].write(uno);
            self.cuantos += 1;
            Ok(())
        }

        pub fn quita(&mut self) -> Option<T> {
            self.cuantos = self.cuantos.checked_sub(1)?;
            // SAFETY: estaba entre los `cuantos` primeros, y al bajar la cuenta nadie vuelve a leerlo.
            Some(unsafe { self.sitio[self.cuantos].assume_init_read() })
        }

        pub fn ver(&self) -> &[T] {
            // SAFETY: los `cuantos` primeros están escritos.
            unsafe { self.sitio[..self.cuantos].assume_init_ref() }
        }
    }

    impl<T, const N: usize> Drop for Pila<T, N> {
        fn drop(&mut self) {
            while self.quita().is_some() {}
        }
    }
}
// endregion

use pila::Pila;

fn main() {
    let mut nombres = Pila::<String, 3>::nueva();
    for uno in ["Ana", "Blas", "Caro", "Dani"] {
        if let Err(fuera) = nombres.pon(uno.to_string()) {
            println!("no cabe {fuera}");
        }
    }
    println!("{:?}", nombres.quita());
    println!("{:?}", nombres.ver());
}
