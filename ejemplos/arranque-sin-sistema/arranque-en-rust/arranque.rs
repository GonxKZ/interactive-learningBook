#![no_std]

use core::panic::PanicInfo;

fn main() -> ! {
    loop {}
}

#[unsafe(no_mangle)]
pub extern "C" fn arrancar() -> ! {
    main()
}

#[unsafe(link_section = ".vectores.reinicio")]
#[unsafe(no_mangle)]
pub static VECTOR_DE_REINICIO: extern "C" fn() -> ! = arrancar;

#[panic_handler]
fn al_fallar(_: &PanicInfo) -> ! {
    loop {}
}
