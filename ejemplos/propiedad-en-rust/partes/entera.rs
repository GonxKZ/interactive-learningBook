struct Ficha {
    nombre: String,
    notas: Vec<i32>,
}

fn guardar(ficha: Ficha) {
    println!("{} con {} notas", ficha.nombre, ficha.notas.len());
}

fn main() {
    let ficha = Ficha { nombre: String::from("Ada"), notas: vec![9, 10] };
    let nombre = ficha.nombre;
    guardar(ficha);
    println!("{nombre}");
}
