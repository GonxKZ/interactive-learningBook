// region: funcion
/// # Safety
/// Por los dos punteros se puede leer y escribir.
unsafe fn escribe_en_los_dos(a: *mut i32, b: *mut i32) {
    // SAFETY: lo promete quien llama.
    unsafe {
        *a = 1;
        *b = 2;
    }
}
// endregion

// region: prueba
#[kani::proof]
fn queda_un_uno_en_a() {
    let mut celdas = [0; 2];
    let i: usize = kani::any();
    let j: usize = kani::any();
    kani::assume(i < 2 && j < 2);
    let inicio = celdas.as_mut_ptr();
    // SAFETY: `i` y `j` no se salen de las dos celdas.
    unsafe { escribe_en_los_dos(inicio.add(i), inicio.add(j)) };
    assert!(celdas[i] == 1);
}
// endregion
