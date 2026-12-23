fn main() {
    let mut notas = vec![7, 8, 9];
    let una = &mut notas[0];
    let otra = &mut notas[2];
    std::mem::swap(una, otra);
    println!("{notas:?}");
}
