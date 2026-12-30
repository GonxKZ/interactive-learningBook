fn anadir_todos(destino: &mut Vec<i32>, origen: &Vec<i32>) {
    for nota in origen {
        destino.push(*nota);
    }
}

fn main() {
    let mut notas = vec![7, 8, 9];
    anadir_todos(&mut notas, &notas);
}
