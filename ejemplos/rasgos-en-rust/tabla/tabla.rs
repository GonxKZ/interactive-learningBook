trait Forma {
    fn area(&self) -> u64;
}

struct Cuadrado(u64);
struct Rectangulo(u64, u64);

impl Forma for Cuadrado {
    fn area(&self) -> u64 {
        self.0 * self.0
    }
}

impl Forma for Rectangulo {
    fn area(&self) -> u64 {
        self.0 * self.1
    }
}

/// Mira dentro de la tabla. Así la escribe rustc 1.98.1, y nadie promete que no cambie.
fn mirar(nombre: &str, forma: &dyn Forma) {
    // SAFETY: un `&dyn` son dos punteros, y las tres primeras casillas de la tabla son números de 8 bytes.
    let (borrar, tamano, alineacion) = unsafe {
        let [_dato, tabla]: [*const usize; 2] = std::mem::transmute(forma);
        (*tabla, *tabla.add(1), *tabla.add(2))
    };
    println!("{nombre}: borrar {borrar}, tamaño {tamano}, alineación {alineacion}, área {}", forma.area());
}

fn main() {
    println!(
        "Cuadrado {} bytes, &Cuadrado {}, &dyn Forma {}",
        size_of::<Cuadrado>(),
        size_of::<&Cuadrado>(),
        size_of::<&dyn Forma>()
    );
    mirar("Cuadrado", &Cuadrado(3));
    mirar("Rectangulo", &Rectangulo(2, 3));
}
