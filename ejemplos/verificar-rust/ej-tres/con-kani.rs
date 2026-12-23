fn reparto(total: u32, a: u32, b: u32) -> u32 {
    total / a.abs_diff(b)
}

fn sin_espacios(texto: [u8; 8]) -> usize {
    let mut i = 0;
    while texto[i] == b' ' {
        i += 1;
    }
    i
}

// region: pruebas
#[kani::proof]
fn reparto_termina() {
    reparto(kani::any(), kani::any(), kani::any());
}

#[kani::proof]
#[kani::unwind(10)]
fn sin_espacios_termina() {
    sin_espacios(kani::any());
}
// endregion
