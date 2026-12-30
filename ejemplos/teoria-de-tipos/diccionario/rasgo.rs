trait Numero: Copy {
    fn suma(self, otro: Self) -> Self;
    fn producto(self, otro: Self) -> Self;
}

impl Numero for i32 {
    fn suma(self, otro: i32) -> i32 { self + otro }
    fn producto(self, otro: i32) -> i32 { self * otro }
}
impl Numero for f64 {
    fn suma(self, otro: f64) -> f64 { self + otro }
    fn producto(self, otro: f64) -> f64 { self * otro }
}

fn cuadrados<T: Numero>(x: T, y: T) -> T {
    x.producto(x).suma(y.producto(y))
}

fn main() {
    println!("{} {}", cuadrados(3, 4), cuadrados(1.5, 2.0));
}
