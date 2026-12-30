#[unsafe(no_mangle)]
pub fn sumar_dos_veces(total: &mut i32, paso: &i32) {
    *total += *paso;
    *total += *paso;
}
