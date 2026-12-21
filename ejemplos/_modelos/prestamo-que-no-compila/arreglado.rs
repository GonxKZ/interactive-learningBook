fn main() {
    let mut numeros = vec![1, 2, 3];
    numeros.push(4);
    // El préstamo empieza después de añadir: ya no hay nada que pueda quedar apuntando al vector viejo.
    let primero = &numeros[0];
    println!("{primero}");
}
