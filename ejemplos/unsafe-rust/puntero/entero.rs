fn main() {
    let nota = 7;
    let direccion = (&raw const nota).addr();
    let p = std::ptr::without_provenance::<i32>(direccion);
    println!("{}", p == &raw const nota);
    println!("{}", unsafe { *p });
}
