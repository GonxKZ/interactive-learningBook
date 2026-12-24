#[unsafe(no_mangle)]
pub fn con_referencias(a: &mut i32, b: &mut i32) -> i32 {
    *a = 1;
    *b = 2;
    *a
}

/// # Safety
/// `a` y `b` tienen que apuntar a enteros que se puedan leer y escribir. Pueden ser el mismo.
#[unsafe(no_mangle)]
pub unsafe fn con_punteros(a: *mut i32, b: *mut i32) -> i32 {
    // SAFETY: lo promete quien llama.
    unsafe {
        *a = 1;
        *b = 2;
        *a
    }
}
