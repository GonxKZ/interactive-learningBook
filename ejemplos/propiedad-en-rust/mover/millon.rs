mod testigo;

// region: programa
fn main() {
    testigo::mira();
    let a = vec![0u8; 1_000_000];
    let antes = a.as_ptr();
    println!("ahora, let b = a");
    let b = a;
    println!("¿los bytes siguen donde estaban? {}", antes == b.as_ptr());
    println!("b ocupa {} bytes", size_of_val(&b));
    drop(b);
    // endregion: programa
    testigo::deja();
}
