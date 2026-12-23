fn main() {
    let mut nota = 5;
    let p = &raw mut nota;
    let a = unsafe { &mut *p };
    let b = unsafe { &mut *p };
    println!("{}", *a + *b);
}
