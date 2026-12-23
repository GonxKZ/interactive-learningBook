fn main() {
    let mut notas = vec![7, 8, 9];
    let (izquierda, derecha) = notas.split_at_mut(2);
    std::mem::swap(&mut izquierda[0], &mut derecha[0]);
    println!("{notas:?}");
}
