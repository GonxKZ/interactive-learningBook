fn di(lado: &str, n: usize) -> usize {
    print!("{lado} ");
    n
}

fn main() {
    let mut v = [7, 7, 7];
    v[di("izquierda", 0)] = di("derecha", 1);
    println!();
    assert_eq!(v, [1, 7, 7]);
}
