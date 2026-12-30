// region: ventana
#[derive(Debug)]
struct Ventana {
    titulo: String,
    ancho: u32,
    alto: u32,
    suavizado: u8,
}

impl Default for Ventana {
    fn default() -> Self {
        Self {
            titulo: "sin título".into(),
            ancho: 800,
            alto: 600,
            suavizado: 0,
        }
    }
}
// endregion

fn main() {
    // region: usa
    let v = Ventana {
        ancho: 1920,
        alto: 1080,
        ..Default::default()
    };
    // endregion
    println!(
        "«{}», {} x {}, suavizado {}",
        v.titulo, v.ancho, v.alto, v.suavizado
    );
}
