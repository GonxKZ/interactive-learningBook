use std::marker::{PhantomData, PhantomPinned};

/// Lo que se contesta mientras nadie diga otra cosa.
trait DeEntrada {
    const UNPIN: &str = "no";
}

struct Mira<T>(PhantomData<T>);
impl<T> DeEntrada for Mira<T> {}

// Si `T` cumple el rasgo, esta constante tapa la de entrada.
impl<T: Unpin> Mira<T> {
    const UNPIN: &str = "sí";
}

macro_rules! tabla {
    ($($tipo:ty),* $(,)?) => {
        $(println!("{:12} {}", stringify!($tipo), Mira::<$tipo>::UNPIN);)*
    };
}

// region: tipos
struct Suelta(#[expect(dead_code)] [u8; 100]);
struct Atada(#[expect(dead_code)] [u8; 100], PhantomPinned);

fn main() {
    tabla!(i32, String, *const u8, Suelta, Atada, Vec<Atada>, &mut Atada, Box<Atada>);
}
// endregion: tipos
