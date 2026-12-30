#[inline(never)]
fn poner(n: &i32, valor: i32) {
    let sitio = n as *const i32 as *mut i32;
    unsafe { sitio.write(valor) };
}

fn main() {
    let n = 1;
    poner(&n, 2);
    println!("{n}");
}
