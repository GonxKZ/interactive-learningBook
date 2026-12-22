fn main() {
    let mut x = 1_i32;
    let p = &raw mut x;

    let marcado = p.map_addr(|direccion| direccion | 1);
    println!("marca: {}", marcado.addr() & 1);

    let limpio = marcado.map_addr(|direccion| direccion & !1);
    unsafe { *limpio = 11 };
    println!("x: {x}");
}
