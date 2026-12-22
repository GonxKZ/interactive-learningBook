use std::mem::{offset_of, size_of};

#[allow(dead_code)]
struct ComoSalio {
    a: u8,
    b: f64,
    c: u8,
}

#[allow(dead_code)]
#[repr(C)]
struct ComoEnC {
    a: u8,
    b: f64,
    c: u8,
}

macro_rules! mira {
    ($que:ident) => {
        println!(
            "{:9} {} bytes, con a en {}, b en {} y c en {}",
            stringify!($que),
            size_of::<$que>(),
            offset_of!($que, a),
            offset_of!($que, b),
            offset_of!($que, c)
        )
    };
}

fn main() {
    mira!(ComoSalio);
    mira!(ComoEnC);
}
