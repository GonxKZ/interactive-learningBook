fn largo<F>(f: F) -> usize
where
    F: for<'a> Fn(&'a str) -> &'a str,
{
    let local = String::from("hola a todos");
    f(&local).len()
}

fn main() {
    println!("{}", largo(|texto| &texto[..4]));
}
