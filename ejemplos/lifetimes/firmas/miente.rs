fn la_primera<'a>(a: &'a str, b: &str) -> &'a str {
    if a.is_empty() { b } else { a }
}

fn main() {
    println!("{}", la_primera("cinco", "seis"));
}
