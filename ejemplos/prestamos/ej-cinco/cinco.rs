fn guardar(texto: String) {
    println!("guardado «{texto}»");
}

fn main() {
    let carta = String::from("hola a todos");
    let principio = &carta[..4];
    guardar(carta);
    println!("{principio}");
}
