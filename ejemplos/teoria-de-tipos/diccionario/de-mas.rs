trait Numero: Copy {
    fn producto(self, otro: Self) -> Self;
}

fn cuadrado<T: Numero>(x: T) -> T {
    x.producto(x) - x
}

fn main() {}
