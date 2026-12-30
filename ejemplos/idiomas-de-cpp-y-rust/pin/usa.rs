mod pin;
use pin::{Entrada, Pin};

fn main() {
    let mut registro = 0u32;
    // SAFETY: es una variable nuestra que hace de registro.
    let pin: Pin<Entrada> = unsafe { Pin::nuevo(&mut registro) };
    // region: usa
    println!("alto: {}", pin.esta_alto());
    let mut pin = pin.a_salida();
    pin.sube();
    // endregion
    #[cfg(sin_cambiar)]
    println!("alto: {}", pin.esta_alto());
    println!("registro: {registro:#010b}");
    println!("el estado ocupa {} bytes", size_of::<Entrada>());
    println!("el pin, {}, y su dirección, {}", size_of::<Pin<Entrada>>(), size_of::<*mut u32>());
}
