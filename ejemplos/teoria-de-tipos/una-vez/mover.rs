fn guardar(ficha: Box<i32>) {
    println!("guardada la {ficha}");
}

fn main() {
    let ficha = Box::new(7);
    guardar(ficha);
    println!("{ficha}");
}
