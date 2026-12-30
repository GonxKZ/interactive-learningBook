fn main() {
    let mut n = 3;
    let mut suma = move || {
        n += 1;
        n
    };
    suma();
    println!("dentro va por {}", suma());
    n += 100;
    println!("fuera vale {n}");
}
