struct Estacion<'a> {
    nombre: &'static str,
    vecinas: Vec<&'a Estacion<'a>>,
}

fn main() {
    let mut sol = Estacion { nombre: "Sol", vecinas: vec![] };
    let mut opera = Estacion { nombre: "Ópera", vecinas: vec![] };
    sol.vecinas.push(&opera);
    opera.vecinas.push(&sol);
    println!("de {} a {}", sol.nombre, sol.vecinas[0].nombre);
}
