use std::thread;

fn main() {
    let mut notas = vec![7, 8, 9, 10];
    let (primeras, ultimas) = notas.split_at_mut(2);
    thread::scope(|ambito| {
        ambito.spawn(|| primeras.reverse());
        ambito.spawn(|| ultimas.reverse());
    });
    notas.push(11);
    println!("{notas:?}");
}
