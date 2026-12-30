const N: u32 = 1 << 20;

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
    println!("comparaciones por elemento  sort_unstable   sort");
    for (nombre, datos) in &entradas {
        // region: contar
        let mut veces = 0u64;
        let mut v = datos.clone();
        v.sort_unstable_by(|a, b| {
            veces += 1;
            a.cmp(b)
        });
        // endregion
        let rapida = veces;
        veces = 0;
        v.clone_from(datos);
        v.sort_by(|a, b| {
            veces += 1;
            a.cmp(b)
        });
        println!("{nombre:<24} {:>16.2} {:>6.2}", rapida as f64 / N as f64, veces as f64 / N as f64);
    }
}
