// region: nodos
enum Nodo {
    Numero(f64),
    Variable(usize),
    Binaria(char, Box<Nodo>, Box<Nodo>),
    #[cfg(falta)]
    Negada(Box<Nodo>),
}
use Nodo::*;
// endregion

// region: evalua
fn evalua(nodo: &Nodo, v: &[f64]) -> f64 {
    match nodo {
        Numero(n) => *n,
        Variable(cual) => v[*cual],
        Binaria(signo, a, b) => {
            let (a, b) = (evalua(a, v), evalua(b, v));
            match signo {
                '+' => a + b,
                '-' => a - b,
                _ => a * b,
            }
        }
    }
}
// endregion

// region: escribe
fn escribe(nodo: &Nodo) -> String {
    match nodo {
        Numero(n) => n.to_string(),
        Variable(cual) => ["x", "y", "z"][*cual].to_string(),
        Binaria(signo, a, b) => {
            format!("({} {signo} {})", escribe(a), escribe(b))
        }
    }
}
// endregion

fn main() {
    let binaria = |s, a, b| Binaria(s, Box::new(a), Box::new(b));
    let expresion = binaria(
        '*',
        binaria('+', Numero(1.0), Variable(0)),
        binaria('-', Numero(3.0), Numero(4.0)),
    );
    println!(
        "{}, con x = 2, vale {}",
        escribe(&expresion),
        evalua(&expresion, &[2.0])
    );
    println!("un nodo ocupa {} bytes", size_of::<Nodo>());
}
