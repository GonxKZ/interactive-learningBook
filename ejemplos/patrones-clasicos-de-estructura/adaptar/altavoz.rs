mod biblioteca {
    /// Lo que viene hecho. Solo se puede usar lo que es público.
    pub struct Altavoz {
        pub ultimo: u8,
    }
    impl Altavoz {
        pub fn toca(&mut self, archivo: &str, porcentaje: u8) {
            println!("altavoz: {archivo} al {porcentaje} %");
            self.ultimo = porcentaje;
        }
    }
}
use biblioteca::Altavoz;

// region: sonido
#[derive(Clone, Copy)]
enum Efecto {
    Paso,
    Golpe,
}

trait Sonido {
    fn suena(&mut self, efecto: Efecto, volumen: f32);
}

fn pelea(sonido: &mut dyn Sonido) {
    sonido.suena(Efecto::Paso, 0.35);
    sonido.suena(Efecto::Golpe, 0.9);
}
// endregion

// region: directo
impl Sonido for Altavoz {
    fn suena(&mut self, efecto: Efecto, volumen: f32) {
        let archivo = match efecto {
            Efecto::Paso => "paso.wav",
            Efecto::Golpe => "golpe.wav",
        };
        self.toca(archivo, (volumen * 100.0).round() as u8);
    }
}
// endregion

fn main() {
    let mut altavoz = Altavoz { ultimo: 0 };
    pelea(&mut altavoz);
    println!("el último, al {} %", altavoz.ultimo);
    println!("Altavoz ocupa {} byte", size_of::<Altavoz>());
    println!("&mut dyn Sonido, {} bytes", size_of::<&mut dyn Sonido>());
}
