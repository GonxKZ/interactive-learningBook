struct Ficha {
    nombre: String,
    notas: Vec<i32>,
}

fn main() {
    let mut ficha = Ficha { nombre: String::from("Ada"), notas: vec![9] };
    let nombre = &ficha.nombre;
    ficha.notas.push(10);
    println!("{nombre}: {:?}", ficha.notas);
}
