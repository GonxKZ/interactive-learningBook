// region: funcion
fn valor_absoluto(x: i32) -> i32 {
    if x < 0 { -x } else { x }
}
// endregion

// region: pruebas
fn main() {
    let mut azar = 2_463_534_242_u32;
    let mut fallos = 0;
    for _ in 0..1_000_000 {
        azar ^= azar << 13;
        azar ^= azar >> 17;
        azar ^= azar << 5;
        if valor_absoluto(azar as i32) < 0 {
            fallos += 1;
        }
    }
    println!("fallos: {fallos}");
}
// endregion
