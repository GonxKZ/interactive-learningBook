// region: funcion
fn escribe_en_los_dos(a: &mut i32, b: &mut i32) {
    *a = 1;
    *b = 2;
}
// endregion

#[kani::proof]
fn queda_un_uno_en_a() {
    let mut a = kani::any();
    let mut b = kani::any();
    escribe_en_los_dos(&mut a, &mut b);
    assert!(a == 1);
}
