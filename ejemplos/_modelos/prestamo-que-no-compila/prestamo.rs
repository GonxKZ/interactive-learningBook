fn main() {
    let mut numeros = vec![1, 2, 3];
    let primero = &numeros[0];
    // Añadir puede mover el vector entero a otro sitio de la memoria, y `primero` apuntaría al viejo.
    numeros.push(4);
    println!("{primero}");
}
