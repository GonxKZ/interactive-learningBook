#![crate_type = "lib"]
mod pin;
use pin::{Entrada, Pin, Salida};

// region: dos
#[unsafe(no_mangle)]
pub fn con_tipos(p: Pin<Entrada>) -> Pin<Salida> {
    p.a_salida()
}

/// # Safety
/// `registro` tiene que valer para leer y para escribir.
#[unsafe(no_mangle)]
pub unsafe fn a_mano(registro: *mut u32) -> *mut u32 {
    unsafe { registro.write_volatile(registro.read_volatile() | 2) };
    registro
}
// endregion
