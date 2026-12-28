// region: funcion
fn el_mayor(a: u8, b: u8, c: u8) -> u8 {
    a | b | c
}

#[kani::proof]
fn ninguno_lo_pasa() {
    let (a, b, c) = (kani::any(), kani::any(), kani::any());
    let m = el_mayor(a, b, c);
    assert!(m >= a && m >= b && m >= c);
}
// endregion
