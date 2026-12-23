mod testigo;

// region: programa
fn saludar() {
    let saludo = String::from("hola");
    {
        let notas = vec![7, 8, 9];
        println!("{} notas", notas.len());
    }
    println!("{saludo}");
}

fn main() {
    testigo::mira();
    saludar();
    println!("ha terminado");
    // endregion: programa
    testigo::deja();
}
