use std::mem::{offset_of, size_of};

struct Suya {
    viva: bool,
    x: f32,
    fija: bool,
    edad: i32,
}

#[repr(C)]
struct ComoEnC {
    viva: bool,
    x: f32,
    fija: bool,
    edad: i32,
}

fn main() {
    println!("de Rust: {} bytes, x en el {}", size_of::<Suya>(), offset_of!(Suya, x));
    println!("como en C: {} bytes, x en el {}", size_of::<ComoEnC>(), offset_of!(ComoEnC, x));
}
