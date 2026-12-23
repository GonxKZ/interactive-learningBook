fn suma(masas: [i32; 10]) -> i32 {
    masas.iter().sum()
}

fn main() {
    println!("{}", suma([1; 10]));
    println!("{}", suma([1; 20]));
}
