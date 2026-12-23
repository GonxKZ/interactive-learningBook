fn largo<F>(f: F) -> usize
where
    F: Fn(&str) -> &str,
{
    let local = String::from("hola a todos");
    f(&local).len()
}

fn main() {
    println!("{}", largo(|texto| &texto[..4]));
}
