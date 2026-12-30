fn main() {
    let texto = unsafe { String::from_utf8_unchecked(vec![b'a', 0xe2]) };
    println!("{} bytes", texto.len());
    println!("{:?}", texto.chars().collect::<Vec<_>>());
}
