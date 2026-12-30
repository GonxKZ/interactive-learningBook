trait Numero: Copy {
    fn por(self, otro: Self) -> Self;
}

impl Numero for i64 {
    fn por(self, otro: i64) -> i64 { self * otro }
}

fn cuadrado<T: Numero>(x: T) -> T { x.por(x) }

fn main() {
    println!("{}", cuadrado("hola"));
}
