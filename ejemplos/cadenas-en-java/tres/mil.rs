fn main() {
    for (nombre, s) in [
        ("1000 aes", "a".repeat(1000)),
        ("1000 eñes", "ñ".repeat(1000)),
        ("1000 euros", "€".repeat(1000)),
        ("999 aes y una clave", "a".repeat(999) + "𝄞"),
    ] {
        let bytes = size_of_val(&s) + s.len();
        println!("{nombre:20} len {}  {bytes} bytes", s.len());
    }
}
