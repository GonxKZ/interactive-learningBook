#[no_mangle]
pub extern "C" fn write(_: i32, _: *const u8, cuantos: usize) -> isize {
    cuantos as isize
}

fn main() {
    println!("hola");
}
