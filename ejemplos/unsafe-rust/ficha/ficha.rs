#[repr(C)]
struct Ficha {
    nombre: [u8; 4],
    clave: [u8; 4],
}

/// La letra que hay en la posición `i`, o nada si no hay tantas.
fn letra(texto: &[u8], i: usize) -> Option<char> {
    if i <= texto.len() {
        Some(char::from(unsafe { *texto.get_unchecked(i) }))
    } else {
        None
    }
}

fn main() {
    let ficha = Ficha { nombre: *b"Rosa", clave: *b"7319" };
    let i = std::env::args().nth(1).unwrap().parse().unwrap();
    println!("{:?}", letra(&ficha.nombre, i));
}
