//! Un disyuntor que comparten muchos hilos. La hora la da quien llama.

use std::sync::atomic::{AtomicU32, AtomicU64, Ordering};

// region: guarda
#[derive(Default)]
pub struct Disyuntor {
    pub fallos: AtomicU32, // seguidos
    pub umbral: u32,
    pub desde: AtomicU64, // hora del último fallo, en milisegundos
    pub pausa: u64,       // cuánto está abierto antes de volver a probar
}
// endregion

#[derive(Debug, PartialEq)]
pub enum Estado {
    Cerrado,
    Abierto,
    MedioAbierto,
}

impl Disyuntor {
    pub fn nuevo(umbral: u32, pausa: u64) -> Self {
        Self {
            umbral,
            pausa,
            ..Self::default()
        }
    }

    // region: estado
    pub fn estado(&self, ahora: u64) -> Estado {
        if self.fallos.load(Ordering::Acquire) < self.umbral {
            Estado::Cerrado
        } else if ahora < self.desde.load(Ordering::Relaxed) + self.pausa {
            Estado::Abierto
        } else {
            Estado::MedioAbierto
        }
    }
    // endregion

    // region: apunta
    /// Si la llamada salió antes del último fallo, no dice nada de ahora.
    pub fn sale_bien(&self, salio: u64) {
        if self.fallos.load(Ordering::Acquire) != 0 && salio >= self.desde.load(Ordering::Relaxed) {
            self.fallos.store(0, Ordering::Relaxed);
        }
    }

    pub fn sale_mal(&self, ahora: u64) {
        self.desde.store(ahora, Ordering::Relaxed);
        // Quien vea la cuenta llena tiene que ver también esa hora.
        self.fallos.fetch_add(1, Ordering::Release);
    }
    // endregion

    // region: uno-solo
    /// En medio abierto pasa quien consiga cambiar la hora.
    /// Los demás ven una hora reciente y vuelven a estar en abierto.
    pub fn deja_pasar(&self, ahora: u64) -> bool {
        if self.fallos.load(Ordering::Acquire) < self.umbral {
            return true;
        }
        let desde = self.desde.load(Ordering::Relaxed);
        ahora >= desde + self.pausa
            && self
                .desde
                .compare_exchange(desde, ahora, Ordering::Relaxed, Ordering::Relaxed)
                .is_ok()
    }
    // endregion
}
