struct Pila<T> { datos: Vec<T> }
impl<T> Pila<T> {
    fn meter(&mut self, x: T) { self.datos.push(x); }
}

fn main() {
    let mut notas = Pila::<i32> { datos: vec![] };
    notas.meter(7.5);
    println!("{}", notas.datos[0]);
}
