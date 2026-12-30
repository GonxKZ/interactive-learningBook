fn mayor(notas: &mut Vec<i32>) -> &mut i32 {
    notas.iter_mut().max().unwrap()
}

fn main() {
    let mut notas = vec![7, 8, 9];
    let una = mayor(&mut notas);
    let otra = mayor(&mut notas);
    *una += *otra;
}
