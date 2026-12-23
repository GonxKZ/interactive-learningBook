// region: escena
/// Unas chispas y su caja, que tiene que estar siempre al día.
#[derive(Default)]
pub struct Escena {
    chispas: Vec<f32>,
    caja: (f32, f32),
}

pub struct Edicion<'a> {
    escena: &'a mut Escena,
}

impl Escena {
    pub fn edita(&mut self) -> Edicion<'_> {
        Edicion { escena: self }
    }
    pub fn caja(&self) -> (f32, f32) {
        self.caja
    }
}

impl Edicion<'_> {
    pub fn chispas(&mut self) -> &mut Vec<f32> {
        &mut self.escena.chispas
    }
}
// endregion

// region: drop
#[cfg(not(sin_drop))]
impl Drop for Edicion<'_> {
    fn drop(&mut self) {
        let juntas = self.escena.chispas.iter();
        self.escena.caja = juntas.fold((f32::MAX, f32::MIN), |(a, b), &x| {
            (a.min(x), b.max(x))
        });
    }
}
// endregion
