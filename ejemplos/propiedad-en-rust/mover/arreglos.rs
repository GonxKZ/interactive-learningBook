// region: orden
fn mirar_antes() {
    let a = vec![7, 8, 9];
    let cuantas = a.len();
    let b = a;
    println!("{}", cuantas + b.len());
}
// endregion: orden

// region: prestar
fn prestar() {
    let a = vec![7, 8, 9];
    let b = &a;
    println!("{}", a.len() + b.len());
}
// endregion: prestar

// region: clonar
fn clonar() {
    let a = vec![7, 8, 9];
    let b = a.clone();
    println!("{}", a.len() + b.len());
}
// endregion: clonar

fn main() {
    mirar_antes();
    prestar();
    clonar();
}
