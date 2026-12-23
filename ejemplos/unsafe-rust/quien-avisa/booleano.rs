fn main() {
    let byte: u8 = std::hint::black_box(2);
    let luz: bool = unsafe { std::mem::transmute(byte) };
    std::hint::black_box(luz);
}
