fn el_mayor(a: u8, b: u8, c: u8) -> u8 {
    a | b | c
}

// region: prueba
#[kani::proof]
fn es_uno_de_los_tres() {
    let (a, b, c) = (kani::any(), kani::any(), kani::any());
    let m = el_mayor(a, b, c);
    assert!(m >= a && m >= b && m >= c);
    assert!(m == a || m == b || m == c);
}
// endregion
