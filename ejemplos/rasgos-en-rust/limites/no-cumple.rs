trait Forma {
    fn area(&self) -> u64;
}

fn total<T: Forma>(formas: &[T]) -> u64 {
    formas.iter().map(|forma| forma.area()).sum()
}

fn main() {
    println!("{}", total(&["un texto"]));
}
