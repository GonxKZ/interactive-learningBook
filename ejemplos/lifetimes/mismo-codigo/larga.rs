#[unsafe(no_mangle)]
pub fn segundo<'a>(par: &'a (i32, i32)) -> &'a i32 {
    &par.1
}
