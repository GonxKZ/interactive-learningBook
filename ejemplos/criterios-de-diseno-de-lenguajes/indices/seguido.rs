// region: suma
#[unsafe(no_mangle)]
#[inline(never)]
pub fn de_uno_en_uno(masas: &[i32]) -> i32 {
    let mut suma = 0i32;
    for i in 0..masas.len() {
        suma = suma.wrapping_add(masas[i]);
    }
    suma
}
// endregion

fn main() {
    println!("{}", de_uno_en_uno(&[1, 2, 3]));
}
