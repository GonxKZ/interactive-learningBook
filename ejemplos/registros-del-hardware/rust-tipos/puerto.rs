use core::ptr::{read_volatile, write_volatile};

/// Un registro de 32 bits del que solo se puede leer.
pub struct SoloLectura(usize);

/// Un registro de 32 bits en el que solo se puede escribir.
pub struct SoloEscritura(usize);

impl SoloLectura {
    pub fn leer(&self) -> u32 {
        unsafe { read_volatile(self.0 as *const u32) }
    }
}

impl SoloEscritura {
    pub fn escribir(&self, valor: u32) {
        unsafe { write_volatile(self.0 as *mut u32, valor) }
    }
}

pub const IDR: SoloLectura = SoloLectura(0x4001_1008);
pub const BSRR: SoloEscritura = SoloEscritura(0x4001_1010);
