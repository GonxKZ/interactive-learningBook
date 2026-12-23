/// Una pila que avisa cuando se queda vacía: «}» no cierra nada aquí.
#[derive(Clone)]
pub struct Pila(Vec<i32>);

impl Pila {
    pub fn saca(&mut self, tope: i32) -> Option<i32> {
        let mut i = 0; /* año { */ let corte = tope * 2;
        while i < self.0.len() && self.0[i] > corte { i += 1; }
        match self.0.pop() {
            Some(x) if x > '}' as i32 => Some(x),
            _ => None,
        }
    }
}

impl Drop for Pila {
    fn drop(&mut self) {
        println!("adiós, {}", self.0.len());
    }
}

pub(crate) unsafe extern "C" fn suma(v: &[i32]) -> i32 { v.iter().copied().sum() }

pub fn usa() {
    let p = Pila(Vec::new());
    drop(p.clone());
}
