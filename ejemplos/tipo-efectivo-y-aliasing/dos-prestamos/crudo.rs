#[inline(never)]
fn f(primero: &mut i32, segundo: &mut i32) -> i32 {
    *primero = 1;
    *segundo = 0;
    *primero
}

fn main() {
    let mut x = 5;
    let crudo = &mut x as *mut i32;
    let devuelto = unsafe { f(&mut *crudo, &mut *crudo) };
    println!("f devuelve {devuelto} y x vale {x}");
}
