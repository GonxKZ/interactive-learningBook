struct Caja<T> { _dentro: T }

fn hondo<T>(n: i32, x: T) -> i32 {
    if n == 0 { return 0; }
    1 + hondo(n - 1, Caja { _dentro: x })
}

fn main() {
    println!("{}", hondo(5, 7));
}
