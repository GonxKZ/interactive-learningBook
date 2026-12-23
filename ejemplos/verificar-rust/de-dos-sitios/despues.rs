fn main() {
    let (mut x, mut y) = (1, 2);
    let r = if x < y { &mut x } else { &mut y };
    y = 20;
    *r = 10;
    println!("{x} {y}");
}
