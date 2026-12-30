struct Pila<T> {
    datos: Vec<T>,
}
impl<T> Pila<T> {
    fn meter(&mut self, x: T) {
        self.datos.push(x);
    }
}

fn maximo<T: PartialOrd>(p: &Pila<T>) -> &T {
    let mut m = &p.datos[0];
    for x in &p.datos {
        if x > m { m = x; }
    }
    m
}

fn main() {
    let mut notas = Pila::<i32> { datos: vec![] };
    notas.meter("nueve");
    notas.meter(7);
    notas.meter(10);
    println!("{}", maximo(&notas));
}
