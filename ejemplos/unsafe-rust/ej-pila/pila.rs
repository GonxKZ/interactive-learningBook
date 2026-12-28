mod pila {
    use std::mem::MaybeUninit;

    pub struct Pila {
        sitio: [MaybeUninit<Box<u32>>; 3],
        cuantos: usize,
    }

    impl Pila {
        pub fn nueva() -> Self {
            Pila { sitio: [const { MaybeUninit::uninit() }; 3], cuantos: 0 }
        }

        pub fn pon(&mut self, uno: u32) {
            self.sitio[self.cuantos].write(Box::new(uno));
            self.cuantos += 1;
        }

        pub fn ver(&self) -> &[Box<u32>] {
            // SAFETY: los `cuantos` primeros están escritos.
            unsafe { self.sitio[..self.cuantos].assume_init_ref() }
        }

        pub fn olvida(&mut self) {
            self.cuantos = 0;
        }

        pub fn llena(&mut self) {
            self.cuantos = 3;
        }
    }
}

fn main() {
    let mut pila = pila::Pila::nueva();
    pila.pon(7);
    if std::env::args().nth(1).as_deref() == Some("olvida") {
        pila.olvida();
    } else {
        pila.llena();
    }
    println!("{:?}", pila.ver());
}
