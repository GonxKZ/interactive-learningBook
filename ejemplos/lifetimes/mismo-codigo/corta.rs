#[unsafe(no_mangle)]
pub fn segundo(par: &(i32, i32)) -> &i32 {
    &par.1
}
