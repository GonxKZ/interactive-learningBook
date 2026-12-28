// region: contrato
#[kani::requires(bajo < alto)]
#[kani::ensures(|m| bajo <= *m && *m < alto)]
fn medio(bajo: usize, alto: usize) -> usize {
    bajo + (alto - bajo) / 2
}

#[kani::proof_for_contract(medio)]
fn medio_cumple() {
    medio(kani::any(), kani::any());
}
// endregion

// region: quien-llama
fn tres_cuartos(bajo: usize, alto: usize) -> usize {
    medio(medio(bajo, alto), alto)
}

#[kani::proof]
#[kani::stub_verified(medio)]
fn tambien_cae_entre_los_dos() {
    let bajo = kani::any();
    let alto = kani::any();
    kani::assume(bajo < alto);
    let t = tres_cuartos(bajo, alto);
    assert!(bajo <= t && t < alto);
}
// endregion
