// region: original
fn elige<'a>(primero: bool, x: &'a mut i32, y: &'a mut i32) -> &'a mut i32 {
    if primero { x } else { y }
}

fn con_referencias(primero: bool, mut x: i32, mut y: i32) -> (i32, i32) {
    let z = elige(primero, &mut x, &mut y);
    *z = 7;
    (x, y)
}
// endregion

// region: pura
fn elige_ida(primero: bool, x: i32, y: i32) -> i32 {
    if primero { x } else { y }
}

fn elige_vuelta(primero: bool, x: i32, y: i32, z: i32) -> (i32, i32) {
    if primero { (z, y) } else { (x, z) }
}

fn sin_referencias(primero: bool, x: i32, y: i32) -> (i32, i32) {
    let _z = elige_ida(primero, x, y);
    let z = 7;
    elige_vuelta(primero, x, y, z)
}
// endregion

// region: prueba
#[kani::proof]
fn dan_lo_mismo() {
    let (primero, x, y) = (kani::any(), kani::any(), kani::any());
    assert!(con_referencias(primero, x, y) == sin_referencias(primero, x, y));
}
// endregion
