pub trait Forma {
    fn area(&self) -> u64;
}

pub struct Cuadrado(u64);
pub struct Rectangulo(u64, u64);

impl Forma for Cuadrado {
    fn area(&self) -> u64 {
        self.0 * self.0
    }
}

impl Forma for Rectangulo {
    fn area(&self) -> u64 {
        self.0 * self.1
    }
}

#[inline(never)]
fn doble<T: Forma>(forma: &T) -> u64 {
    forma.area() * 2
}

#[inline(never)]
fn doble_dyn(forma: &dyn Forma) -> u64 {
    forma.area() * 2
}

#[unsafe(no_mangle)]
pub fn prueba(c: &Cuadrado, r: &Rectangulo) -> [u64; 4] {
    [doble(c), doble(r), doble_dyn(c), doble_dyn(r)]
}
