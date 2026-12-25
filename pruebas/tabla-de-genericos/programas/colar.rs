struct Pila<T> { datos: Vec<T> }
impl<T: Copy> Pila<T> {
    fn meter(&mut self, x: T) { self.datos.push(x); }
    fn ultimo(&self) -> T { self.datos[self.datos.len() - 1] }
}
fn main() {
    let mut p = Pila::<NUMERO> { datos: vec![] };
    p.meter(7 as NUMERO);
    p.meter("nueve");
    println!("{}", p.ultimo() + 1 as NUMERO);
}
