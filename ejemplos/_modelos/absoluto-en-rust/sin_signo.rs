fn valor_absoluto(x: i32) -> u32 {
    if x < 0 { (x as u32).wrapping_neg() } else { x as u32 }
}

#[kani::proof]
fn es_la_distancia_al_cero() {
    let x: i32 = kani::any();
    assert!(i64::from(valor_absoluto(x)) == i64::from(x).abs());
}
