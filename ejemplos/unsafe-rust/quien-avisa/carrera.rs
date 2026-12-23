static mut CUENTA: u32 = 0;

fn main() {
    let otro = std::thread::spawn(|| unsafe { CUENTA += 1 });
    unsafe { CUENTA += 1 };
    otro.join().unwrap();
}
