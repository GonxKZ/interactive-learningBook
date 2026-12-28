// region: parte
fn parte<T>(datos: &mut [T], medio: usize) -> (&mut [T], &mut [T]) {
    (&mut datos[..medio], &mut datos[medio..])
}
// endregion

fn main() {
    println!("{:?}", parte(&mut [5, 7, 9, 4], 1));
}
