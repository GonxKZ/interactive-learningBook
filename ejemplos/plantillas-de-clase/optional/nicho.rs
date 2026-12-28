use std::mem::size_of;

fn main() {
    println!("bool   {}  con Option {}", size_of::<bool>(), size_of::<Option<bool>>());
    println!("i32    {}  con Option {}", size_of::<i32>(), size_of::<Option<i32>>());
    println!("&i32   {}  con Option {}", size_of::<&i32>(), size_of::<Option<&i32>>());
}
