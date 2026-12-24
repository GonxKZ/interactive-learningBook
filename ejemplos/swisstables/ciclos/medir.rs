use std::arch::asm;
use std::collections::HashMap;
use std::hash::{BuildHasher, BuildHasherDefault, Hasher, RandomState};
use std::hint::black_box;

// region: hash
/// La misma cuenta que `mezclar` en C++.
#[derive(Default)]
struct Mezclar(u64);

impl Hasher for Mezclar {
    fn write_u64(&mut self, k: u64) {
        let k = k.wrapping_mul(0xb7d3_5a1e_9c46_f02b);
        self.0 = k ^ (k >> 32);
    }
    fn write(&mut self, _: &[u8]) {
        unreachable!("solo hay claves de 64 bits")
    }
    fn finish(&self) -> u64 {
        self.0
    }
}
// endregion

fn ciclos() -> u64 {
    let (bajos, altos): (u32, u32);
    unsafe { asm!("lfence", "rdpru", "lfence", in("ecx") 1, out("eax") bajos, out("edx") altos) };
    u64::from(altos) << 32 | u64::from(bajos)
}

unsafe extern "C" {
    fn sched_getcpu() -> i32;
    fn sched_setaffinity(proceso: i32, bytes: usize, mascara: *const u64) -> i32;
}

fn fijar() {
    let uno: u64 = 1 << unsafe { sched_getcpu() };
    unsafe { sched_setaffinity(0, 8, &uno) };
}

fn azar(s: &mut u64) -> u64 {
    *s ^= *s << 13;
    *s ^= *s >> 7;
    *s ^= *s << 17;
    *s
}

fn ciclos_por_busqueda<S: BuildHasher>(tabla: &HashMap<u64, u64, S>, claves: &[u64]) -> f64 {
    for k in &claves[..60_000] {
        black_box(tabla.get(k));
    }
    let antes = ciclos();
    for k in &claves[60_000..] {
        black_box(tabla.get(k).copied());
        unsafe { asm!("lfence") };
    }
    (ciclos() - antes) as f64 / (claves.len() - 60_000) as f64
}

struct Caso {
    casillas: usize,
    dieciseisavos: usize,
    mezclada: HashMap<u64, u64, BuildHasherDefault<Mezclar>>,
    con_semilla: HashMap<u64, u64, RandomState>,
    si: Vec<u64>,
    no: Vec<u64>,
}

fn preparar(casillas: usize, dieciseisavos: usize) -> Caso {
    let mut s = 2026;
    // Se piden siete octavos de las casillas, que es lo que cabe sin crecer.
    let caben = casillas / 8 * 7;
    let mut mezclada = HashMap::with_capacity_and_hasher(caben, BuildHasherDefault::default());
    let mut con_semilla = HashMap::with_capacity(caben);
    let dentro: Vec<u64> = (0..casillas / 16 * dieciseisavos).map(|_| azar(&mut s)).collect();
    for &k in &dentro {
        mezclada.insert(k, 1);
        con_semilla.insert(k, 1);
    }
    assert_eq!(mezclada.capacity(), caben);
    let si = (0..80_000).map(|_| dentro[azar(&mut s) as usize % dentro.len()]).collect();
    let no = (0..80_000).map(|_| azar(&mut s)).collect();
    Caso { casillas, dieciseisavos, mezclada, con_semilla, si, no }
}

fn main() {
    fijar();
    let casos: Vec<Caso> = [1 << 16, 1 << 22]
        .into_iter()
        .flat_map(|casillas| [7, 14].map(|d| preparar(casillas, d)))
        .collect();
    for _ in 0..15 {
        for c in &casos {
            let mib = (c.casillas * 16) >> 20;
            let (a, b) = (ciclos_por_busqueda(&c.mezclada, &c.si), ciclos_por_busqueda(&c.mezclada, &c.no));
            println!("{mib} {} rust {a:.1} {b:.1}", c.dieciseisavos);
            let (a, b) = (ciclos_por_busqueda(&c.con_semilla, &c.si), ciclos_por_busqueda(&c.con_semilla, &c.no));
            println!("{mib} {} rust-con-semilla {a:.1} {b:.1}", c.dieciseisavos);
        }
    }
}
