fn main() {
    let caja = Box::new(42);
    let puntero: *const i32 = &*caja;
    drop(caja);
    println!("{}", unsafe { *puntero });
}
