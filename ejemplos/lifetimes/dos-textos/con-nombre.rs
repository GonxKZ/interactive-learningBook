fn la_larga<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let una = String::from("cinco");
    let otra = String::from("seis");
    println!("{}", la_larga(&una, &otra));
}
