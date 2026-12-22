fn abrigo(grados: i32) -> i32 {
    let capas;
    if grados < 15 {
        capas = 2;
    }
    if grados < 15 {
        return capas;
    }
    0
}

fn main() {
    println!("abrigo(8) = {}", abrigo(8));
}
