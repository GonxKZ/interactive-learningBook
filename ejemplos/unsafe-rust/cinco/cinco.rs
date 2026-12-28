/// # Safety
/// `p` tiene que apuntar a un `u32` que se pueda leer.
unsafe fn leer(p: *const u32) -> u32 {
    // SAFETY: lo promete quien llama.
    unsafe { *p }
}

/// # Safety
/// Todos los bytes a cero tienen que ser un valor correcto del tipo.
unsafe trait DeCeros: Sized {
    fn de_ceros() -> Self {
        // SAFETY: lo promete quien implementa el rasgo.
        unsafe { std::mem::zeroed() }
    }
}
// SAFETY: el cero es un `u32`.
unsafe impl DeCeros for u32 {}

static mut LLAMADAS: u32 = 0;

union Bits {
    como_numero: u32,
    como_decimal: f32,
}

fn main() {
    let x = 7;
    let p = &raw const x;
    let bits = Bits { como_decimal: 1.0 };

    // SAFETY: `x` sigue ahí, solo hay un hilo y 4 bytes cualesquiera son un `u32`.
    unsafe {
        LLAMADAS += 1;
        let copia = LLAMADAS;
        println!("por el puntero: {}", *p);
        println!("con la función: {}", leer(p));
        println!("llamadas: {copia}");
        println!("los bits de 1.0: {:#x}", bits.como_numero);
    }
    println!("de ceros: {}", u32::de_ceros());
}
