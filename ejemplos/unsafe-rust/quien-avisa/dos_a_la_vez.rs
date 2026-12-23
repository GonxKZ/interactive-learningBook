fn main() {
    let mut nota = 5;
    let p = &raw mut nota;
    let a = unsafe { &mut *p };
    let b = unsafe { &mut *p };
    *a = 1;
    *b = 2;
    std::hint::black_box(*a);
}
