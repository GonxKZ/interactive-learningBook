fn main() {
    let mut largos = Vec::new();
    for n in 1..4 {
        let texto = "a".repeat(n);
        largos.push(&texto);
    }
    println!("{}", largos.len());
}
