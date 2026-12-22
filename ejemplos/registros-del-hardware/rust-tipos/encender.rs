mod puerto;
use puerto::{BSRR, IDR};

#[unsafe(no_mangle)]
pub fn encender() {
    BSRR.escribir(1 << 8);
}

#[unsafe(no_mangle)]
pub fn botones() -> u32 {
    IDR.leer()
}
