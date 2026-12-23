/// Un futuro como `espera`, con un `poll` que recibe una `&mut` corriente.
struct Espera {
    datos: [u8; 100],
    trozo: *const u8,
    empezado: bool,
}

impl Espera {
    fn con(numero: u8) -> Self {
        Espera { datos: [numero; 100], trozo: std::ptr::null(), empezado: false }
    }

    fn poll(&mut self) -> Option<u8> {
        if !self.empezado {
            self.trozo = &self.datos[10];
            self.empezado = true;
            return None;
        }
        // Se fía de que nadie la ha movido desde la vez anterior.
        Some(unsafe { *self.trozo })
    }
}

fn sacar(caja: Box<Espera>) -> Espera {
    *caja
}

fn main() {
    let mut caja = Box::new(Espera::con(7));
    println!("{:?}", caja.poll());
    let mut fuera = sacar(caja);
    println!("¿contesta algo? {}", fuera.poll().is_some());
}
