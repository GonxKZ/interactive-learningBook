fn main() {
    let mut azar = 2_463_534_242_u32;
    let mut vuelta = 0_u64;
    while azar as i32 != i32::MIN {
        azar ^= azar << 13;
        azar ^= azar >> 17;
        azar ^= azar << 5;
        vuelta += 1;
    }
    println!("sale en la vuelta {vuelta}");
}
