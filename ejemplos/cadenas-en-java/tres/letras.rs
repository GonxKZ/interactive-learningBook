fn main() {
    // region: letras
    let s = "año";
    println!("{:?}", s.as_bytes());
    println!("{:?}", s.chars().nth(2));
    for (byte, letra) in s.char_indices() {
        print!("{byte}:{letra} ");
    }
    println!();
    println!("{:?} y {:?}", s.get(0..2), s.get(0..3));
    // endregion
}
