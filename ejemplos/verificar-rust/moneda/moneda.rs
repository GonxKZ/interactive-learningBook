// region: moneda
struct Moneda {
    cara: Option<bool>,
}

fn mira(moneda: &mut Moneda, tira: fn() -> bool) -> bool {
    match moneda.cara {
        Some(cara) => cara,
        None => {
            let cara = tira();
            moneda.cara = Some(cara);
            cara
        }
    }
}
// endregion

// region: prueba
#[kani::proof]
fn sale_igual_las_dos_veces() {
    let mut moneda = Moneda { cara: None };
    let primera = mira(&mut moneda, kani::any);
    let segunda = mira(&mut moneda, kani::any);
    assert!(primera == segunda);
}
// endregion
