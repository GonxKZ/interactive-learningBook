#[inline(never)]
unsafe fn f(entero: *mut i32, real: *mut f32) -> i32 {
    unsafe {
        *entero = 1;
        *real = 0.0;
        *entero
    }
}

fn main() {
    let mut x = 5;
    let crudo = &mut x as *mut i32;
    let devuelto = unsafe { f(crudo, crudo as *mut f32) };
    println!("f devuelve {devuelto} y x vale {x}");
}
