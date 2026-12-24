struct Tarifas {
    cafe: i64,
    tostada: i64,
    desayuno: i64,
}

// region: prestada
fn cobra(t: &Tarifas) -> bool {
    t.cafe + t.tostada == t.desayuno
}

fn main() {
    let vigente = Box::new(Tarifas { cafe: 130, tostada: 170, desayuno: 300 });
    let en_la_mano = &vigente;
    drop(vigente);
    println!("{}", cobra(en_la_mano));
}
// endregion
