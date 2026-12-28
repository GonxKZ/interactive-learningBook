// La misma clase, con los mismos seis miembros.
// region: miembros
pub struct Chispas {
    x: Vec<f32>,
    vx: Vec<f32>,
    visible: Vec<u8>,
    cuantas: usize,
    dt: f32,
    borde: f32,
}

impl Chispas {
    pub fn avanza(&mut self) {
        for i in 0..self.cuantas {
            self.x[i] += self.vx[i] * self.dt;
            self.visible[i] = (self.x[i] < self.borde) as u8;
        }
    }
}
// endregion

#[unsafe(no_mangle)]
#[inline(never)]
pub fn mide_rust(c: &mut Chispas) {
    c.avanza();
}

fn main() {
    const CUANTAS: usize = 100_000;
    let mut c = Chispas {
        x: (0..CUANTAS).map(|i| i as f32).collect(),
        vx: vec![1.0; CUANTAS],
        visible: vec![0; CUANTAS],
        cuantas: CUANTAS,
        dt: 1.0 / 64.0,
        borde: 50_000.0,
    };
    mide_rust(&mut c);
    println!("se ven {}", c.visible.iter().filter(|&&v| v == 1).count());
}
