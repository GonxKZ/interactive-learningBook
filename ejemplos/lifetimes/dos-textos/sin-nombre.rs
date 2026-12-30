fn la_larga(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    println!("{}", la_larga("cinco", "seis"));
}
