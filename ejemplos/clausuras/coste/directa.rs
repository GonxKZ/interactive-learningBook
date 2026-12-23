#[unsafe(no_mangle)]
pub fn prueba(x: u32, k: u32) -> u32 {
    (x * k + 1) * k + 1
}
