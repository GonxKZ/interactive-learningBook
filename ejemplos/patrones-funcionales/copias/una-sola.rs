// region: rasgo
pub trait Cuenta {
    fn mira(&mut self, marca: u32);
}
// endregion

macro_rules! cuentas {
    ($($tipo:ident($tope:literal)),*) => {$(
        #[derive(Default)]
        struct $tipo { suma: u64, cuantas: u32 }
        impl Cuenta for $tipo {
            fn mira(&mut self, marca: u32) {
                if marca < $tope {
                    self.suma += u64::from(marca);
                    self.cuantas += 1;
                }
            }
        }
    )*};
}
// region: ocho
// Ocho tipos, que solo se distinguen en el tope.
cuentas!(H3(10800), H4(14400), H5(18000), H6(21600),
         M10(600), M20(1200), M30(1800), M40(2400));
// endregion

// region: copias
#[inline(never)]
pub fn copiada<C: Cuenta>(marcas: &[u32], c: &mut C) {
    for &marca in marcas {
        c.mira(marca);
    }
}
// endregion

// region: una
#[inline(never)]
pub fn una_sola(marcas: &[u32], c: &mut dyn Cuenta) {
    for &marca in marcas {
        c.mira(marca);
    }
}
// endregion

fn main() {
    let modo = std::env::args().nth(1).unwrap_or_default();
    let vueltas: u32 = std::env::args().nth(2).map_or(1, |v| v.parse().unwrap());
    let marcas: Vec<u32> = (0..1000).map(|i| i * 7919 % 22_000).collect();
    let mut total = 0;
    macro_rules! todas {
        ($($tipo:ident),*) => {$(
            let mut c = $tipo::default();
            for _ in 0..vueltas {
                if modo == "copias" { copiada(&marcas, &mut c) }
                else { una_sola(&marcas, &mut c) }
            }
            total += c.suma + u64::from(c.cuantas);
        )*};
    }
    todas!(H3, H4, H5, H6, M10, M20, M30, M40);
    println!("{total}");
}
