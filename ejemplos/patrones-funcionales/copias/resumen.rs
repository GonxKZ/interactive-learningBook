// region: rasgo
/// Lo que se puede acumular: hay un principio y hay cómo juntar dos.
pub trait Acumula {
    fn vacio() -> Self;
    fn junta(self, otro: Self) -> Self;
}

pub fn resume<T, A: Acumula>(cosas: &[T], mira: impl Fn(&T) -> A) -> A {
    cosas.iter().map(mira).fold(A::vacio(), A::junta)
}
// endregion

// region: casos
#[derive(Debug, PartialEq)]
pub struct Suma(pub u64);
#[derive(Debug, PartialEq)]
pub struct Mejor(pub Option<u32>);

impl Acumula for Suma {
    fn vacio() -> Self { Suma(0) }
    fn junta(self, otro: Self) -> Self { Suma(self.0 + otro.0) }
}
impl Acumula for Mejor {
    fn vacio() -> Self { Mejor(None) }
    fn junta(self, otro: Self) -> Self {
        Mejor(self.0.into_iter().chain(otro.0).min())
    }
}
/// Dos que se acumulan a la vez.
impl<A: Acumula, B: Acumula> Acumula for (A, B) {
    fn vacio() -> Self { (A::vacio(), B::vacio()) }
    fn junta(self, otro: Self) -> Self {
        (self.0.junta(otro.0), self.1.junta(otro.1))
    }
}
// endregion

#[inline(never)]
fn total(marcas: &[u32]) -> Suma { resume(marcas, |&s| Suma(u64::from(s))) }
#[inline(never)]
fn mejor(marcas: &[u32]) -> Mejor { resume(marcas, |&s| Mejor(Some(s))) }

// region: usa
#[inline(never)]
fn las_dos(marcas: &[u32]) -> (Suma, Mejor) {
    resume(marcas, |&s| (Suma(u64::from(s)), Mejor(Some(s))))
}
// endregion

fn main() {
    // Con `black_box` el compilador no sabe que son tres.
    let marcas = std::hint::black_box(vec![13_930, 9_912, 12_001]);
    println!("{:?}", total(&marcas));
    println!("{:?}", mejor(&marcas));
    println!("{:?}", las_dos(&marcas));
    println!("{:?}", las_dos(&marcas[..0]));
}
