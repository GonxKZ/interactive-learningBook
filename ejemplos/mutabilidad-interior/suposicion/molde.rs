fn poner(n: &i32, valor: i32) {
    unsafe { *(n as *const i32 as *mut i32) = valor };
}

fn main() {
    let n = 1;
    poner(&n, 2);
    println!("{n}");
}
