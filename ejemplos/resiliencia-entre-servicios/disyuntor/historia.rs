//! Una mala tarde de un proveedor, con un reloj que movemos nosotros.

mod disyuntor;
use disyuntor::Disyuntor;

/// El proveedor está caído entre el segundo 2 y el 12.
fn contesta(ahora: u64) -> bool {
    !(2_000..12_000).contains(&ahora)
}

fn main() {
    // region: historia
    let d = Disyuntor::nuevo(3, 5_000);
    println!("    ms  estado         qué pasa");
    for ahora in [
        1_000, 2_000, 3_000, 4_000, 5_000, 9_000, 10_000, 14_000, 15_000,
    ] {
        let estado = d.estado(ahora);
        let pasa = if !d.deja_pasar(ahora) {
            "error en el acto, sin llamar"
        } else if contesta(ahora) {
            d.sale_bien(ahora);
            "llama y le contestan"
        } else {
            d.sale_mal(ahora);
            "llama y falla"
        };
        println!("{ahora:6}  {:13}  {pasa}", format!("{estado:?}"));
    }
    // endregion
    println!("ocupa {} bytes", size_of::<Disyuntor>());
}
