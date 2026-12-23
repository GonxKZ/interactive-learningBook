fn la_primera(a: &str, b: &str) -> &str {
    println!("de {a} y {b}");
    a
}

fn main() {
    println!("{}", la_primera("cinco", "seis"));
}
