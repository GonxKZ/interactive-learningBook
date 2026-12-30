// region: nucleo
use std::fmt;

#[derive(Clone, PartialEq)]
pub enum Formula {
    Letra(char),
    Implica(Box<Formula>, Box<Formula>),
}

pub fn implica(a: &Formula, b: &Formula) -> Formula {
    Formula::Implica(Box::new(a.clone()), Box::new(b.clone()))
}

/// Lo de dentro no lleva `pub`, así que fuera de este archivo no se puede fabricar ninguno.
pub struct Teorema(Formula);

impl Teorema {
    pub fn dice(&self) -> &Formula {
        &self.0
    }
}

/// A → (B → A)
pub fn axioma_k(a: &Formula, b: &Formula) -> Teorema {
    Teorema(implica(a, &implica(b, a)))
}

/// (A → (B → C)) → ((A → B) → (A → C))
pub fn axioma_s(a: &Formula, b: &Formula, c: &Formula) -> Teorema {
    let izquierda = implica(a, &implica(b, c));
    Teorema(implica(&izquierda, &implica(&implica(a, b), &implica(a, c))))
}

/// De A → B y de A, sale B.
pub fn modus_ponens(regla: &Teorema, dato: &Teorema) -> Option<Teorema> {
    match &regla.0 {
        Formula::Implica(a, b) if **a == dato.0 => Some(Teorema((**b).clone())),
        _ => None,
    }
}
// endregion

impl fmt::Display for Formula {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Formula::Letra(cual) => write!(f, "{cual}"),
            Formula::Implica(a, b) => match **a {
                Formula::Implica(..) => write!(f, "({a}) → {b}"),
                _ => write!(f, "{a} → {b}"),
            },
        }
    }
}
