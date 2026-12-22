fn f(primero: &mut i32, segundo: &mut i32) -> i32 {
    *primero = 1;
    *segundo = 0;
    *primero
}

fn main() {
    let mut x = 5;
    let devuelto = f(&mut x, &mut x);
    println!("f devuelve {devuelto} y x vale {x}");
}
