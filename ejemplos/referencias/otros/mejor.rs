fn mayor<'a>(a: &'a i32, b: &'a i32) -> &'a i32 {
    if a > b { a } else { b }
}

fn leer() -> i32 { 7 }

fn main() {
    let mejor = mayor(&leer(), &3);
    println!("{mejor}");
}
