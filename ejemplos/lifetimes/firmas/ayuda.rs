fn la_primera<'a>(a: &'a str, b: &'a str) -> &'a str {
    println!("de {a} y {b}");
    a
}

fn main() {
    let una = String::from("cinco");
    let mejor;
    {
        let otra = String::from("seis");
        mejor = la_primera(&una, &otra);
    }
    println!("{mejor}");
}
