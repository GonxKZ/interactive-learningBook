fn main() {
    let mut notas = vec![7, 8, 9];
    let una = &mut notas;
    let otra = &mut notas;
    una.push(10);
    otra.push(11);
}
