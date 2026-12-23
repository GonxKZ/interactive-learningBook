use std::ffi::{CStr, c_char, c_int};

unsafe extern "C" {
    /// La posición del primer bit a 1, contando desde 1, o 0 si no hay ninguno.
    safe fn ffs(n: c_int) -> c_int;
    unsafe fn getenv(nombre: *const c_char) -> *const c_char;
}

/// Lo que vale una variable del entorno, si está.
fn variable(nombre: &CStr) -> Option<String> {
    // SAFETY: un `CStr` acaba en cero.
    let p = unsafe { getenv(nombre.as_ptr()) };
    if p.is_null() {
        return None;
    }
    // SAFETY: no es nulo, y entonces `getenv` da un texto acabado en cero. Este programa no cambia el entorno.
    let texto = unsafe { CStr::from_ptr(p) };
    Some(texto.to_string_lossy().into_owned())
}

fn main() {
    println!("{} {}", ffs(40), ffs(0));
    println!("{:?} {:?}", variable(c"USER"), variable(c"NO_ESTA"));
}
