fn main() {
    let lista = vec![3, -1, 4];
    let cuantos = move || lista.len();
    println!("{} {}", cuantos(), lista.len());
}
