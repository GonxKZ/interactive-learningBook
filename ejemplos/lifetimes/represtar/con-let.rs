fn main() {
    let mut notas = vec![7];
    let una = &mut notas;
    let otra = una;
    otra.push(10);
    una.push(11);
}
