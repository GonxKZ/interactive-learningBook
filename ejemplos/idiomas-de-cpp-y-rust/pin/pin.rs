use std::ptr::{read_volatile, write_volatile};

// region: tipos
pub struct Entrada;
pub struct Salida;

/// Un pin de la placa. `estado` no guarda nada: solo lo mira el compilador.
pub struct Pin<Estado> {
    registro: *mut u32,
    #[allow(dead_code)]
    estado: Estado,
}
// endregion

const ES_SALIDA: u32 = 1 << 1;
const ALTO: u32 = 1 << 4;
const LEIDO: u32 = 1 << 5;

// region: transicion
impl Pin<Entrada> {
    /// # Safety
    /// `registro` tiene que ser el de un pin, y no puede haber otro `Pin` con él.
    pub unsafe fn nuevo(registro: *mut u32) -> Self {
        Pin { registro, estado: Entrada }
    }
    pub fn a_salida(self) -> Pin<Salida> {
        // SAFETY: lo ha prometido quien llamó a `nuevo`.
        unsafe {
            let r = read_volatile(self.registro);
            write_volatile(self.registro, r | ES_SALIDA);
        }
        Pin { registro: self.registro, estado: Salida }
    }
    pub fn esta_alto(&self) -> bool {
        // SAFETY: lo mismo.
        unsafe { read_volatile(self.registro) & LEIDO != 0 }
    }
}

impl Pin<Salida> {
    pub fn sube(&mut self) {
        // SAFETY: lo mismo.
        unsafe {
            let r = read_volatile(self.registro);
            write_volatile(self.registro, r | ALTO);
        }
    }
}
// endregion
