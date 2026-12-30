mod testigo;

// region: programa
fn main() {
    testigo::mira();
    let a = vec![0u8; 1_000_000];
    println!("ahora, a.clone()");
    let b = a.clone();
    println!("{} y {}", a.len(), b.len());
    drop(a);
    drop(b);
    // endregion: programa
    testigo::deja();
}
