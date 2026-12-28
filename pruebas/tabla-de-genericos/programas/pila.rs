use std::any::TypeId;
struct Persona { _nombre: String, _edad: i32 }
struct Pila<T> { datos: Vec<T> }
impl<T> Pila<T> {
    #[inline(never)]
    fn meter(&mut self, x: T) { self.datos.push(x); }
}
fn main() {
    let codigos = [
        Pila::<i32>::meter as fn(&mut Pila<i32>, i32) as *const (),
        Pila::<f64>::meter as fn(&mut Pila<f64>, f64) as *const (),
        Pila::<String>::meter as fn(&mut Pila<String>, String) as *const (),
        Pila::<Persona>::meter as fn(&mut Pila<Persona>, Persona) as *const (),
    ];
    let clases = [TypeId::of::<Pila<i32>>(), TypeId::of::<Pila<f64>>(), TypeId::of::<Pila<String>>(), TypeId::of::<Pila<Persona>>()];
    for i in 0..4 {
        for j in i + 1..4 {
            println!("{i} {j} {} {}", if codigos[i] == codigos[j] { "mismo" } else { "otro" },
                if clases[i] == clases[j] { "misma" } else { "otra" });
        }
    }
}
