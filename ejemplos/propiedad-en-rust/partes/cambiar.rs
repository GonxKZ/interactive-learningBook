fn main() {
    let mut nombres = vec![String::from("Ada"), String::from("Grace")];
    let primero = std::mem::take(&mut nombres[0]);
    println!("{primero}, y queda {nombres:?}");
}
