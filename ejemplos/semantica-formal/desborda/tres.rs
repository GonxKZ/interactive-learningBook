fn main() {
    let cola = i64::MAX;
    println!("estricta: {:?}", cola.checked_add(1));
    println!("con tope: {}", cola.saturating_add(1));
    println!("modular:  {}", cola.wrapping_add(1));
}
