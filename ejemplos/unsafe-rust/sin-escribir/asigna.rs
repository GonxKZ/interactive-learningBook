use std::mem::MaybeUninit;

fn main() {
    let mut sitio = MaybeUninit::<String>::uninit();
    let p = sitio.as_mut_ptr();
    unsafe { *p = String::from("Ana") };
    println!("{}", unsafe { &*p });
}
