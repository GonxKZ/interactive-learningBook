// region: dos
/// Dos elementos distintos de `datos`, los dos para escribir. Nada si alguno no está o si es el mismo.
fn dos<T>(datos: &mut [T], i: usize, j: usize) -> Option<(&mut T, &mut T)> {
    if i == j || i >= datos.len() || j >= datos.len() {
        return None;
    }
    let inicio = datos.as_mut_ptr();
    // SAFETY: `i` y `j` están dentro de `datos` y son distintos, así que las dos referencias llegan a
    // elementos distintos. `datos` sigue prestado mientras alguna de las dos viva.
    unsafe { Some((&mut *inicio.add(i), &mut *inicio.add(j))) }
}
// endregion

fn main() {
    let mut notas = [5, 7, 9, 4];
    if let Some((a, b)) = dos(&mut notas, 3, 0) {
        std::mem::swap(a, b);
    }
    println!("{notas:?} {:?} {:?}", dos(&mut [1, 2], 1, 1), dos(&mut [1, 2], 0, 2));

    let [a, b] = notas.get_disjoint_mut([0, 1]).unwrap();
    *a += *b;
    println!("{notas:?}");
}
