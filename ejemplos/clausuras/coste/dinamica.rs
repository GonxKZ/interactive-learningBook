#[unsafe(no_mangle)]
pub fn dos_veces(f: &dyn Fn(u32) -> u32, x: u32) -> u32 {
    f(f(x))
}
