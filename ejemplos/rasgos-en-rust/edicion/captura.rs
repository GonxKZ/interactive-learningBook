fn cuantas(notas: &Vec<i32>) -> impl std::fmt::Display {
    notas.len()
}

fn main() {
    let mut notas = vec![7, 8, 9];
    let antes = cuantas(&notas);
    notas.push(10);
    println!("{antes} antes, {} ahora", notas.len());
}
