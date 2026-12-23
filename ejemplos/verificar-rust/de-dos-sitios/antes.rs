fn main() {
    let (mut x, mut y) = (1, 2);
    let r = if x < y { &mut x } else { &mut y };
    *r = 10;
    y = 20;
    println!("{x} {y}");
}
