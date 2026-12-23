#[unsafe(no_mangle)]
pub extern "C" fn media(suma: i32, cuantas: i32) -> i32 {
    suma / cuantas
}
