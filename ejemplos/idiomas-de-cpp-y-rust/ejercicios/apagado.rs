use std::ptr::{read_volatile, write_volatile};

// region: apagado
pub struct Apagado;
pub struct Entrada;
pub struct Salida;

pub struct Pin<Estado> {
    registro: *mut u32,
    #[allow(dead_code)]
    estado: Estado,
}

const ENCENDIDO: u32 = 1 << 0;
const ES_SALIDA: u32 = 1 << 1;

impl<Estado> Pin<Estado> {
    /// Escribe unos bits, deja los demás y cambia de estado.
    fn pasa_a<Otro>(self, quita: u32, pon: u32, estado: Otro)
        -> Pin<Otro> {
        // SAFETY: lo ha prometido quien llamó a `nuevo`.
        unsafe {
            let r = read_volatile(self.registro);
            write_volatile(self.registro, (r & !quita) | pon);
        }
        Pin { registro: self.registro, estado }
    }
    pub fn apaga(self) -> Pin<Apagado> {
        self.pasa_a(ENCENDIDO | ES_SALIDA, 0, Apagado)
    }
}

impl Pin<Apagado> {
    /// # Safety
    /// `registro` tiene que ser el de un pin, y no puede haber otro `Pin`
    /// con él.
    pub unsafe fn nuevo(registro: *mut u32) -> Self {
        Pin { registro, estado: Apagado }
    }
    pub fn de_entrada(self) -> Pin<Entrada> {
        self.pasa_a(ES_SALIDA, ENCENDIDO, Entrada)
    }
    pub fn de_salida(self) -> Pin<Salida> {
        self.pasa_a(0, ENCENDIDO | ES_SALIDA, Salida)
    }
}
// endregion

fn main() {
    let mut registro = 0u32;
    // SAFETY: es una variable nuestra que hace de registro.
    let pin = unsafe { Pin::nuevo(&mut registro) };
    // region: usa
    let pin = pin.de_salida();
    let pin = pin.apaga();
    let pin = pin.de_entrada();
    // endregion
    #[cfg(sin_apagar)]
    let pin = pin.de_salida();
    println!("un pin ocupa {} bytes", size_of_val(&pin));
    println!("registro: {registro:#04b}");
}
