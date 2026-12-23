use std::ptr;

fn main() {
    let mut x = 1_i32;
    let p = &raw mut x;

    let solo_direccion = ptr::without_provenance_mut::<i32>(p.addr());
    println!("misma dirección: {}", solo_direccion == p);

    let numero = p.expose_provenance();
    let q = ptr::with_exposed_provenance_mut::<i32>(numero);
    unsafe { *q = 12 };
    println!("x: {x}");
}
