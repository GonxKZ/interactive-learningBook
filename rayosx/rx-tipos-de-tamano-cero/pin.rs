pub struct Entrada;
pub struct Salida;

pub struct Pin<Estado> {
    pub registro: *mut u32,
    pub estado: Estado,
}

const ES_SALIDA: u32 = 0b10;

/// # Safety
/// `pin.registro` tiene que valer para leer y para escribir.
#[unsafe(no_mangle)]
pub unsafe fn a_salida(pin: Pin<Entrada>) -> Pin<Salida> {
    let Pin { registro, estado: _ } = pin;
    let antes = unsafe { registro.read_volatile() };
    unsafe { registro.write_volatile(antes | ES_SALIDA) };
    Pin { registro, estado: Salida }
}

#[unsafe(no_mangle)]
pub fn bytes_del_estado() -> usize {
    size_of::<Entrada>()
}

#[unsafe(no_mangle)]
pub fn bytes_del_pin() -> usize {
    size_of::<Pin<Entrada>>()
}
