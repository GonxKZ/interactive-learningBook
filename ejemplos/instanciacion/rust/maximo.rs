#[inline(never)]
fn maximo<T: PartialOrd>(a: T, b: T) -> T {
    if a < b { b } else { a }
}

fn main() {
    println!("{} {} {}", maximo(3, 7), maximo(2.5, 0.5), maximo("Ana", "Zoe"));
}
