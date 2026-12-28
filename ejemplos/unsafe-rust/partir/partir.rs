use std::slice;

fn parte<T>(datos: &mut [T], medio: usize) -> (&mut [T], &mut [T]) {
    let cuantos = datos.len();
    let inicio = datos.as_mut_ptr();
    assert!(medio <= cuantos);
    // SAFETY: `medio` no pasa de `cuantos`, así que los dos trozos caen dentro de `datos`. No comparten
    // ningún elemento, y mientras vivan nadie puede usar `datos`, porque el préstamo es suyo.
    unsafe {
        (
            slice::from_raw_parts_mut(inicio, medio),
            slice::from_raw_parts_mut(inicio.add(medio), cuantos - medio),
        )
    }
}

fn main() {
    let mut notas = [5, 7, 9, 4];
    let (primeras, ultimas) = parte(&mut notas, 1);
    std::mem::swap(&mut primeras[0], &mut ultimas[2]);
    println!("{notas:?}");
}
