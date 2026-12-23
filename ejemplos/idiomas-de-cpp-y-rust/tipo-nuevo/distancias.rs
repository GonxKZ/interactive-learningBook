use std::fmt;
use std::ops::Add;

// region: distancias
#[derive(Clone, Copy, PartialEq, PartialOrd, Debug)]
struct Kilometros(f64);

#[derive(Clone, Copy, PartialEq, PartialOrd, Debug)]
struct Millas(f64);

impl From<Millas> for Kilometros {
    fn from(m: Millas) -> Self {
        Kilometros(m.0 * 1.609344)
    }
}
// endregion

// region: de-paso
impl Add for Kilometros {
    type Output = Kilometros;
    fn add(self, otro: Self) -> Self {
        Kilometros(self.0 + otro.0)
    }
}

impl fmt::Display for Kilometros {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:.1} km", self.0)
    }
}
// endregion

fn main() {
    // region: usa
    let a_pie = Kilometros(3.5);
    let en_coche = Millas(10.0);
    println!("{}", a_pie + en_coche.into());
    // endregion
    #[cfg(mezcla)]
    println!("{}", a_pie + en_coche);
    println!("{} bytes, como un f64", size_of::<Kilometros>());
}
