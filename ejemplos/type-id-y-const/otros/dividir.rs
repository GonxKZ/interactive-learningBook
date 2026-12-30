fn dividir(notas: &mut [i32], entre: &i32) {
    for nota in notas {
        *nota /= *entre;
    }
}

fn main() {
    let mut notas = [10, 20, 30, 40];
    dividir(&mut notas, &notas[0]);
    println!("{notas:?}");
}
