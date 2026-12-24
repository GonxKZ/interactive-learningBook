use std::any::Any;

// region: igual
fn igual<T: 'static>(mut x: T) -> T {
    if let Some(n) = (&mut x as &mut dyn Any).downcast_mut::<i32>() {
        *n += 1;
    }
    x
}
// endregion

fn main() {
    println!("{} {}", igual("hola"), igual(3));
}
