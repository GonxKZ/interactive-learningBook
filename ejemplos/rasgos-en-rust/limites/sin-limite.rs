fn total<T>(formas: &[T]) -> u64 {
    let mut suma = 0;
    for forma in formas {
        suma += forma.area();
    }
    suma
}

fn main() {}
