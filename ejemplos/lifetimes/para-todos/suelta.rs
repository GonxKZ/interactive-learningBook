fn main() {
    let cortar = |texto: &str| &texto[..4];
    println!("{}", cortar("hola a todos"));
}
