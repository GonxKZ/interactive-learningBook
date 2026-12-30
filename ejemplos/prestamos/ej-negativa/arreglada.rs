// region: funcion
fn primera_negativa(notas: &mut Vec<i32>) -> &mut i32 {
    let donde = match notas.iter().position(|nota| *nota < 0) {
        Some(donde) => donde,
        None => {
            notas.push(-1);
            notas.len() - 1
        }
    };
    &mut notas[donde]
}
// endregion: funcion

fn main() {
    let mut notas = vec![7, -8, 9];
    *primera_negativa(&mut notas) = 0;
    *primera_negativa(&mut notas) = 5;
    println!("{notas:?}");
}
