fn main() {
    let notas = [5, 7, 9, 4];
    let p = unsafe { notas.as_ptr().add(100) };
    println!("{}", p.is_null());
}
