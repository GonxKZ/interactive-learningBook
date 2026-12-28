fn main() {
    let edad: i32 = "41".parse().unwrap();
    let mut notas = Vec::new();
    notas.push(7u8);
    println!("{edad} {notas:?}");
}
