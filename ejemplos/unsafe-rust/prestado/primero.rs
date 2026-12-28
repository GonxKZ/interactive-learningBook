fn main() {
    let mut notas = [5, 7, 9, 4];
    let p: *mut i32 = &mut notas[0];
    unsafe { *p.add(1) = 10 };
    println!("{notas:?}");
}
