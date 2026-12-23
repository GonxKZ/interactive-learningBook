fn primero<L: IntoIterator>(lista: L) -> Option<L::Item> {
    let mut i: L::IntoIter = lista.into_iter();
    let p: Option<L::Item> = i.next();
    p
}

fn main() {
    println!("{:?}", primero(vec![7, 9, 4]));
    println!("{:?}", "7".parse::<i32>());
    #[cfg(sin_dos_puntos)]
    println!("{:?}", "7".parse<i32>());
}
