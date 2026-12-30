fn primera_negativa(notas: &mut Vec<i32>) -> &mut i32 {
    for nota in notas.iter_mut() {
        if *nota < 0 {
            return nota;
        }
    }
    notas.push(-1);
    notas.last_mut().unwrap()
}

fn main() {
    let mut notas = vec![7, -8, 9];
    *primera_negativa(&mut notas) = 0;
    *primera_negativa(&mut notas) = 5;
    println!("{notas:?}");
}
