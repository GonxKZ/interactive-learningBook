fn main() {
    let notas = vec![7, 8, 9];
    let quien_cambia = &mut notas;
    quien_cambia.push(10);
}
