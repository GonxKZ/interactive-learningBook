fn medio(bajo: usize, alto: usize) -> usize {
    (bajo + alto) / 2
}

// region: prueba
#[kani::proof]
fn cae_entre_los_dos() {
    let bajo: usize = kani::any();
    let alto: usize = kani::any();
    kani::assume(bajo < alto && alto <= isize::MAX as usize);
    let m = medio(bajo, alto);
    assert!(bajo <= m && m < alto);
}
// endregion
