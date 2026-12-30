fn suma(notas: &[i32]) -> i32 {
    let mut total = 0;
    for nota in notas {
        total += nota;
    }
    total
}

fn main() {
    let notas = vec![7, 8, 9];
    let fijas = [1, 2];
    println!("{} {} {}", suma(&notas), suma(&notas[1..]), suma(&fijas));
    println!("{} bytes", size_of_val(&&notas[1..]));

    let saludo = String::from("hola a todos");
    let primera: &str = &saludo[..4];
    println!("{primera}, {} bytes", size_of_val(&primera));
}
