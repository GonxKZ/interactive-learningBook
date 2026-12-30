fn main() {
    std::mem::forget(vec![1u8; 1_000_000]);
    let fija: &'static mut [u8; 5000] = Box::leak(Box::new([2; 5000]));
    println!("{}", fija[0]);
}
