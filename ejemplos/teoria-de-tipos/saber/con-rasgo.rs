fn igual<T: Default>(_x: T) -> T {
    T::default()
}

fn main() {
    println!("{}", igual(5));
}
