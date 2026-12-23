/// La letra que hay en la posición `i`, o nada si no hay tantas.
fn letra(texto: &[u8], i: usize) -> Option<char> {
    if i <= texto.len() {
        Some(char::from(unsafe { *texto.get_unchecked(i) }))
    } else {
        None
    }
}

// region: main
fn main() {
    println!("{:?}", letra(b"Rosa", 3));
    println!("{:?}", letra(b"Rosa", 4));
    println!("esto ya no se ve");
}
// endregion
