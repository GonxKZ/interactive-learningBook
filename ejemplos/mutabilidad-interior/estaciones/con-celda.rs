use std::cell::Cell;

struct Estacion<'a> {
    nombre: &'static str,
    siguiente: Cell<Option<&'a Estacion<'a>>>,
}

fn main() {
    let sol = Estacion { nombre: "Sol", siguiente: Cell::new(None) };
    let opera = Estacion { nombre: "Ópera", siguiente: Cell::new(None) };
    sol.siguiente.set(Some(&opera));
    opera.siguiente.set(Some(&sol));

    let mut aqui = &sol;
    for _ in 0..4 {
        print!("{} ", aqui.nombre);
        if let Some(otra) = aqui.siguiente.get() {
            aqui = otra;
        }
    }
    println!();
}
