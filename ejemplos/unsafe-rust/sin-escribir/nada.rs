use std::mem::MaybeUninit;

fn siempre_cierto(x: u8) -> bool {
    x < 120 || x == 120 || x > 120
}

fn main() {
    let x: u8 = unsafe { MaybeUninit::uninit().assume_init() };
    println!("{}", siempre_cierto(x));
}
