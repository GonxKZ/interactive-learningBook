fn media(a: u8, b: u8) -> u8 {
    (a + b) / 2
}

fn main() {
    let numeros: Vec<u8> = std::env::args().skip(1).map(|n| n.parse().unwrap()).collect();
    println!("media: {}", media(numeros[0], numeros[1]));
}
