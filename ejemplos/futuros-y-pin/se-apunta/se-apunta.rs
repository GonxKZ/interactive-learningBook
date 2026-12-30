/// Lo mismo que guarda `espera` cuando está parada, escrito a mano.
struct Parada {
    datos: [u8; 100],
    /// Apunta al décimo de los datos de esta misma `Parada`.
    trozo: *const u8,
}

impl Parada {
    fn nueva() -> Self {
        Parada { datos: [7; 100], trozo: std::ptr::null() }
    }

    fn empieza(&mut self) {
        self.trozo = &self.datos[10];
    }

    fn se_apunta_a_si_misma(&self) -> bool {
        self.trozo == &self.datos[10]
    }

    fn cuanto_se_ha_ido(&self) -> isize {
        let ahora = &raw const self.datos[10];
        (ahora.addr() as isize - self.trozo.addr() as isize).abs()
    }
}

fn main() {
    let mut una = Parada::nueva();
    una.empieza();
    println!("antes:   {}", una.se_apunta_a_si_misma());
    let otra = Box::new(una);
    println!("después: {}", otra.se_apunta_a_si_misma());
    println!("¿se ha ido más de cien bytes? {}", otra.cuanto_se_ha_ido() > 100);
}
