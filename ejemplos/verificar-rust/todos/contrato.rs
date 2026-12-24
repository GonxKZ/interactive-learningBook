fn valor_absoluto(x: i32) -> i32 {
    if x < 0 { -x } else { x }
}

// region: prueba
#[kani::proof]
fn cumple_su_contrato() {
    let x: i32 = kani::any();
    kani::assume(x != i32::MIN);
    let y = valor_absoluto(x);
    assert!(y >= 0);
    assert!(y == x || y == -x);
}
// endregion
