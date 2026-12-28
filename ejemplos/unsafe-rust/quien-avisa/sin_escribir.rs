fn main() {
    let caja = Box::<[u8; 64]>::new_uninit();
    let x = unsafe { *caja.as_ptr().cast::<u8>() };
    if x == 7 {
        println!("siete");
    }
}
