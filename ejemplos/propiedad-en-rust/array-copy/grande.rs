#[derive(Clone, Copy)]
struct Foto([u8; 1_000_000]);

fn main() {
    let a = Foto([7; 1_000_000]);
    let b = a;
    println!("{} {}", a.0.len(), b.0.len());
    println!("{}", if std::ptr::eq(&a, &b) { "la misma" } else { "son dos" });
}
