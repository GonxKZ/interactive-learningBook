use std::mem::size_of_val;

fn main() {
    let siete = || 7;
    let n = 5u32;
    let presta = || n + 1;
    let se_lleva = move || n + 1;
    let caja = vec![3, -1, 4];
    let se_lleva_la_caja = move || caja.len();

    println!("sin capturar nada: {} bytes", size_of_val(&siete));
    println!("presta n: {} bytes", size_of_val(&presta));
    println!("se lleva n: {} bytes", size_of_val(&se_lleva));
    println!("se lleva la caja: {} bytes", size_of_val(&se_lleva_la_caja));
    println!("{} {} {} {}", siete(), presta(), se_lleva(), se_lleva_la_caja());
}
