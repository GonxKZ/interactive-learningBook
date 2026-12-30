fn main() {
    // region: copiar
    let real = vec![10.0, 9.5, 8.1];
    let mut prueba = real;
    prueba[2] = 99.0;
    println!("real {}, prueba {}", real[2], prueba[2]);
    // endregion
}
