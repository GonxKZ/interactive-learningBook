mod nucleo;
use nucleo::*;

// region: prueba
/// p → p, con dos axiomas y una regla.
fn identidad(p: &Formula) -> Option<Teorema> {
    let pp = implica(p, p);
    let uno = axioma_s(p, &pp, p);
    let dos = modus_ponens(&uno, &axioma_k(p, &pp))?;
    modus_ponens(&dos, &axioma_k(p, p))
}
// endregion

fn main() {
    let p = Formula::Letra('p');
    if let Some(teorema) = identidad(&p) {
        println!("teorema: {}", teorema.dice());
    }
    let mal = modus_ponens(&axioma_k(&p, &p), &axioma_k(&p, &p));
    println!("con un dato que no encaja: {}", mal.map_or("nada".to_string(), |t| t.dice().to_string()));
}
