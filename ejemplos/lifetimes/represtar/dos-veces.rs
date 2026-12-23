fn anadir(notas: &mut Vec<i32>, nota: i32) {
    notas.push(nota);
}

fn anadir_dos(notas: &mut Vec<i32>) {
    anadir(notas, 10);
    anadir(notas, 11);
}

fn main() {
    let mut notas = vec![7];
    anadir_dos(&mut notas);
    println!("{notas:?}");
}
