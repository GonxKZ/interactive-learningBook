fn main() {
    let mut nombres = ["Ada", "Blas"].into_iter();
    let mut siguiente = || nombres.next().unwrap().to_string();
    let turno = siguiente() + " y " + &siguiente();
    println!("Rust: {turno}");
}
