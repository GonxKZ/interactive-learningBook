#![no_std]
#![no_main]

use core::ffi::{c_char, c_int};
use core::panic::PanicInfo;

#[link(name = "c")]
unsafe extern "C" {
    fn puts(texto: *const c_char) -> c_int;
}

#[panic_handler]
fn en_panico(_: &PanicInfo) -> ! {
    loop {}
}

#[unsafe(no_mangle)]
extern "C" fn main() -> c_int {
    // SAFETY: el texto acaba en cero.
    unsafe { puts(c"hola, sin std".as_ptr()) };
    0
}
