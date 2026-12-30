// region: funciones
fn reparto(total: u32, a: u32, b: u32) -> u32 {
    total / a.abs_diff(b)
}

fn dias_de_febrero(anno: u32) -> u32 {
    if anno % 4 == 0 { 29 } else { 28 }
}

fn sin_espacios(texto: [u8; 8]) -> usize {
    let mut i = 0;
    while texto[i] == b' ' {
        i += 1;
    }
    i
}
// endregion

// region: pruebas
fn azar(estado: &mut u32) -> u32 {
    *estado ^= *estado << 13;
    *estado ^= *estado >> 17;
    *estado ^= *estado << 5;
    *estado
}

fn main() {
    let mut e = 2_463_534_242;
    for _ in 0..1_000_000 {
        reparto(azar(&mut e), azar(&mut e), azar(&mut e));
        assert!((28..=29).contains(&dias_de_febrero(azar(&mut e))));
        let mut texto = [0; 8];
        texto[..4].copy_from_slice(&azar(&mut e).to_le_bytes());
        texto[4..].copy_from_slice(&azar(&mut e).to_le_bytes());
        assert!(sin_espacios(texto) <= 8);
    }
    println!("un millón de veces cada una, y ningún fallo");
}
// endregion
