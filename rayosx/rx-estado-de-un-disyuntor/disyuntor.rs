use std::sync::atomic::{AtomicU32, AtomicU64, Ordering};

pub struct Disyuntor {
    fallos: AtomicU32,
    umbral: u32,
    desde: AtomicU64,
    pausa: u64,
}

#[unsafe(no_mangle)]
pub static PAGOS: Disyuntor = Disyuntor {
    fallos: AtomicU32::new(0),
    umbral: 5,
    desde: AtomicU64::new(0),
    pausa: 30_000,
};

#[unsafe(no_mangle)]
pub fn deja_pasar(d: &Disyuntor, ahora: u64) -> bool {
    if d.fallos.load(Ordering::Acquire) < d.umbral {
        return true;
    }
    let desde = d.desde.load(Ordering::Relaxed);
    ahora >= desde + d.pausa
        && d.desde
            .compare_exchange(desde, ahora, Ordering::Relaxed, Ordering::Relaxed)
            .is_ok()
}

#[unsafe(no_mangle)]
pub fn sale_bien(d: &Disyuntor, salio: u64) {
    if d.fallos.load(Ordering::Acquire) != 0 && salio >= d.desde.load(Ordering::Relaxed) {
        d.fallos.store(0, Ordering::Relaxed);
    }
}

#[unsafe(no_mangle)]
pub fn sale_mal(d: &Disyuntor, ahora: u64) {
    d.desde.store(ahora, Ordering::Relaxed);
    d.fallos.fetch_add(1, Ordering::Release);
}
