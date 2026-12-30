struct Ficha {
    nombre: String,
    notas: Vec<i32>,
}

fn main() {
    let ficha = Ficha { nombre: String::from("Ada"), notas: vec![9, 10] };
    let nombre = ficha.nombre;
    println!("{nombre} tiene {} notas", ficha.notas.len());
}
