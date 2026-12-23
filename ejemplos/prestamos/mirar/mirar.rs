fn cuantas(notas: &Vec<i32>) -> usize {
    notas.len()
}

fn anadir(notas: &mut Vec<i32>) {
    notas.push(10);
}

fn main() {
    let mut notas = vec![7, 8, 9];
    println!("hay {}", cuantas(&notas));
    anadir(&mut notas);
    println!("ahora, {notas:?}");
    println!("una referencia ocupa {} bytes", size_of::<&Vec<i32>>());
}
