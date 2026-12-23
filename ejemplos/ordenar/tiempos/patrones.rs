const N: u32 = 1 << 24;

#[repr(C)]
struct Momento {
    segundos: i64,
    nanos: i64,
}

unsafe extern "C" {
    fn clock_gettime(reloj: i32, momento: *mut Momento) -> i32;
}

/// Milisegundos de procesador que ha gastado este hilo.
fn milisegundos() -> f64 {
    const DEL_HILO: i32 = 3;
    let mut m = Momento { segundos: 0, nanos: 0 };
    unsafe { clock_gettime(DEL_HILO, &mut m) };
    m.segundos as f64 * 1e3 + m.nanos as f64 / 1e6
}

/// El mismo generador que usa el programa de C++, para que los dos ordenen lo mismo.
struct Azar(u64);
impl Azar {
    fn uno(&mut self) -> u32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 32) as u32
    }
}

fn llenar(cada: impl Fn(u32, &mut Azar) -> u32) -> Vec<u32> {
    let mut azar = Azar(88172645463325252);
    (0..N).map(|i| cada(i, &mut azar)).collect()
}

fn main() {
    let entradas: [(&str, Vec<u32>); 7] = [
        ("al azar", llenar(|_, azar| azar.uno())),
        ("en orden", llenar(|i, _| i)),
        ("al revés", llenar(|i, _| N - i)),
        ("al revés, por parejas", llenar(|i, _| (N - i) / 2)),
        ("dieciséis valores", llenar(|_, azar| azar.uno() % 16)),
        ("en orden, y mil sueltos", llenar(|i, azar| if azar.uno() % 1024 == 0 { azar.uno() % N } else { i })),
        ("dos mitades en orden", llenar(|i, _| i % (N / 2))),
    ];
    for _ in 0..5 {
        for (nombre, datos) in &entradas {
            let ordenar: [(&str, fn(&mut [u32])); 2] = [("sort_unstable", <[u32]>::sort_unstable), ("sort", <[u32]>::sort)];
            for (algoritmo, ordenar) in ordenar {
                let mut v = datos.clone();
                let antes = milisegundos();
                ordenar(&mut v);
                let tarda = milisegundos() - antes;
                assert!(v.is_sorted());
                println!("{nombre};{algoritmo};{tarda:.0}");
            }
        }
    }
}
