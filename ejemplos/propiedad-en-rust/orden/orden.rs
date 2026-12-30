struct Aviso(&'static str);

impl Drop for Aviso {
    fn drop(&mut self) {
        println!("  se destruye {}", self.0);
    }
}

// region: pareja
struct Pareja {
    _primero: Aviso,
    _segundo: Aviso,
}

fn variables_y_campos() {
    let _a = Aviso("a");
    let _pareja = Pareja { _segundo: Aviso("segundo"), _primero: Aviso("primero") };
    let _b = Aviso("b");
}
// endregion: pareja

// region: repetido
fn mismo_nombre() {
    let x = Aviso("la primera x");
    println!("  hay una, {}", x.0);
    let x = Aviso("la segunda x");
    println!("  hay otra, {}", x.0);
}
// endregion: repetido

// region: reasignar
fn otro_valor() {
    let mut x = Aviso("el valor viejo");
    println!("  antes de asignar, {}", x.0);
    x = Aviso("el valor nuevo");
    println!("  después, {}", x.0);
}
// endregion: reasignar

// region: raya
fn con_raya() {
    let _ = Aviso("el de la raya");
    let _x = Aviso("el de _x");
    println!("  última línea");
}
// endregion: raya

fn main() {
    match std::env::args().nth(1).as_deref() {
        Some("campos") => variables_y_campos(),
        Some("repetido") => mismo_nombre(),
        Some("reasignar") => otro_valor(),
        _ => con_raya(),
    }
}
