// region: clase
trait Numero: Copy {
    fn por(self, otro: Self) -> Self;
}

impl Numero for i64 {
    fn por(self, otro: i64) -> i64 { self * otro }
}

impl Numero for f64 {
    fn por(self, otro: f64) -> f64 { self * otro }
}

fn cuadrado<T: Numero>(x: T) -> T { x.por(x) }
// endregion

// region: a-mano
struct DeNumero<T> {
    por: fn(T, T) -> T,
}

const DE_ENTERO: DeNumero<i64> = DeNumero { por: |a, b| a * b };
const DE_REAL: DeNumero<f64> = DeNumero { por: |a, b| a * b };

fn cuadrado_a_mano<T: Copy>(numero: &DeNumero<T>, x: T) -> T { (numero.por)(x, x) }
// endregion

fn main() {
    // region: usa
    println!("{} {}", cuadrado(3), cuadrado(1.5));
    println!("{} {}", cuadrado_a_mano(&DE_ENTERO, 3), cuadrado_a_mano(&DE_REAL, 1.5));
    // endregion
}
