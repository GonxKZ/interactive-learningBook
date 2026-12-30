fn primera_negativa(notas: &mut Vec<i32>) -> &mut i32 {
    for (i, nota) in notas.iter_mut().enumerate() {
        if *nota < 0 {
            return &mut notas[i];
        }
    }
    notas.push(-1);
    notas.last_mut().unwrap()
}

fn main() {
    let mut notas = vec![7, -3, 9, 5];
    *primera_negativa(&mut notas) = 0;
    println!("{notas:?}");
}
