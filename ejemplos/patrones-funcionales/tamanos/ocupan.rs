#[allow(dead_code)]
enum Fallo { Vacio, NoEsNumero, FueraDeRango }

// region: mide
macro_rules! mide {
    ($($tipo:ty),*) => {$(
        println!("{:<38}{:>3}", stringify!($tipo), size_of::<$tipo>());
    )*};
}

fn main() {
    mide!(Option<bool>, Option<u32>, Option<f64>, Option<Box<u32>>);
    mide!(Option<Option<bool>>, Result<f64, Fallo>, Result<f64, String>);
}
// endregion
