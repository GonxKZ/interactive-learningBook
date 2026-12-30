//! El mismo ratón. Cada estado lleva sus datos y nadie más los ve.
use Raton::*;

#[derive(Clone, Copy)]
enum Suceso {
    Pulsa,
    Mueve,
    Suelta,
    Escape,
}

// region: raton
type Punto = (i32, i32);

enum Raton {
    Quieto,
    Apretado { desde: Punto },
    Trazando { puntos: Vec<Punto> },
}

impl Raton {
    // Se lleva el estado viejo y devuelve el nuevo.
    fn ocurre(self, s: Suceso, p: Punto, diario: &mut Vec<String>) -> Raton {
        match (self, s) {
            (Quieto, Suceso::Pulsa) => Apretado { desde: p },
            (Apretado { desde }, Suceso::Mueve) => {
                Trazando { puntos: vec![desde, p] }
            }
            (Apretado { .. }, Suceso::Suelta) => {
                diario.push("un punto".to_string());
                Quieto
            }
            (Trazando { mut puntos }, Suceso::Mueve) => {
                puntos.push(p);
                Trazando { puntos }
            }
            (Trazando { puntos }, Suceso::Suelta) => {
                diario.push(format!("un trazo de {}", puntos.len()));
                Quieto
            }
            (_, Suceso::Escape) => Quieto,
            (igual, _) => igual,
        }
    }
}
// endregion

fn main() {
    let mut raton = Quieto;
    let mut diario = Vec::new();
    let sucesos = [
        Suceso::Pulsa,
        Suceso::Suelta,
        Suceso::Pulsa,
        Suceso::Mueve,
        Suceso::Mueve,
        Suceso::Suelta,
        Suceso::Pulsa,
        Suceso::Mueve,
        Suceso::Escape,
    ];
    for (i, s) in (0..).zip(sucesos) {
        raton = raton.ocurre(s, (i, i), &mut diario);
    }
    println!("{}", diario.join(", "));
    println!("el ratón ocupa {} bytes", std::mem::size_of::<Raton>());
}
