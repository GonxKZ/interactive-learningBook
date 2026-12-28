#[inline(never)]
fn dos(a: &mut i32, b: &mut i32) -> i32 {
    *a = 1;
    *b = 2;
    *a
}

// region: main
fn main() {
    let mut nota = 5;
    let p = &raw mut nota;
    println!("{}", unsafe { dos(&mut *p, &mut *p) });
}
// endregion
