// region: declara
#[derive(Default)]
struct Particula {
    id: i32,
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    viva: bool,
    edad: i32,
}

#[link(name = "fisica")]
unsafe extern "C" {
    fn avanza(p: *mut Particula, dt: f32);
    fn rapidez(p: *const Particula) -> f32;
}
// endregion

// region: usa
fn main() {
    use std::mem::offset_of;
    println!("edad está en el byte {}", offset_of!(Particula, edad));
    let mut p = Particula { y: 10.0, vx: 3.0, vy: 4.0, viva: true, ..Default::default() };
    // No es verdad que `Particula` sea la `struct` de C. Es lo que se quiere ver.
    unsafe {
        println!("rapidez {}", rapidez(&p));
        avanza(&mut p, 0.25);
    }
    println!("x={} y={:.4} edad={} id={}", p.x, p.y, p.edad, p.id);
}
// endregion
