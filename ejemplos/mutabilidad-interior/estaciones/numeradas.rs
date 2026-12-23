struct Estacion {
    nombre: &'static str,
    vecinas: Vec<usize>,
}

fn main() {
    let mut red = vec![
        Estacion { nombre: "Sol", vecinas: vec![] },
        Estacion { nombre: "Ópera", vecinas: vec![] },
    ];
    red[0].vecinas.push(1);
    red[1].vecinas.push(0);
    red[1].nombre = "Ópera (en obras)";

    let sol = &red[0];
    println!("de {} a {}", sol.nombre, red[sol.vecinas[0]].nombre);
}
