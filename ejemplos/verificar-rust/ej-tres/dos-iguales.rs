fn main() {
    let iguales = (1..=u32::MAX)
        .filter(|&estado| {
            let mut azar = estado;
            azar ^= azar << 13;
            azar ^= azar >> 17;
            azar ^= azar << 5;
            azar == estado
        })
        .count();
    println!("números a los que les sigue el mismo: {iguales}");
}
