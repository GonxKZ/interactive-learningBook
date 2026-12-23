fn main() {
    let caja = Box::new(42);
    let p: *const i32 = &*caja;
    drop(caja);
    println!("{}", unsafe { *p });
}
