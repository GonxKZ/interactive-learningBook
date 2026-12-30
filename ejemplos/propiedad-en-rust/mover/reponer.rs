fn main() {
    let mut a = vec![7, 8, 9];
    let b = a;
    a = vec![1];
    println!("{} y {}", a.len(), b.len());
}
