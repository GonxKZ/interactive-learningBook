fn valor_absoluto(x: i32) -> i32 {
    if x < 0 { -x } else { x }
}

fn main() {
    println!("{}", valor_absoluto(i32::MIN));
}
