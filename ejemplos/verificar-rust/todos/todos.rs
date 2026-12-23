fn valor_absoluto(x: i32) -> i32 {
    if x < 0 { -x } else { x }
}

#[kani::proof]
fn nunca_es_negativo() {
    let x: i32 = kani::any();
    assert!(valor_absoluto(x) >= 0);
}
