use std::mem::size_of_val;

fn main() {
    let notas = vec![7, 4, 9, 2, 8];
    // region: externo
    let mut pasos = notas.iter(); // externo, lo mueve quien lo usa
    let primera = pasos.next();
    let segunda = pasos.next();
    // endregion
    println!("{primera:?} {segunda:?}, y quedan {}", pasos.len());
    // region: interno
    notas.iter().for_each(|n| print!("{n} ")); // interno
    // endregion
    println!();
    println!("el de un vector ocupa {} bytes", size_of_val(&pasos));
    let altas = notas.iter().map(|n| n * 10).filter(|n| *n > 50);
    println!("con map y filter encima, {}", size_of_val(&altas));
    println!("{:?}", altas.collect::<Vec<_>>());
}
