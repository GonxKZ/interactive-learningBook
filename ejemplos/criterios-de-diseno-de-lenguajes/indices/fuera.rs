fn main() {
    let cajas = [10, 20, 30, 40];
    let indice = std::env::args().count() + 3;
    println!("{}", cajas[indice]);
}
