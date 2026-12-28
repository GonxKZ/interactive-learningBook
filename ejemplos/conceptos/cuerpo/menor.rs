fn distintos<T: PartialEq>(a: &T, b: &T) -> bool {
    a < b || b < a
}

fn main() {
    println!("{}", distintos(&1, &2));
}
