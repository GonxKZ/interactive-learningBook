fn dos_veces(f: impl Fn(u32) -> u32, x: u32) -> u32 {
    f(f(x))
}

#[unsafe(no_mangle)]
pub fn prueba(x: u32, k: u32) -> u32 {
    dos_veces(|y| y * k + 1, x)
}
