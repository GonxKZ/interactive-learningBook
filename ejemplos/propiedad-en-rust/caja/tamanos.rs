fn main() {
    let caja = Box::new([0u8; 4096]);
    println!("lo de dentro {}, la caja {}", size_of_val(&*caja), size_of_val(&caja));
    println!("Option<Box<i32>> {}", size_of::<Option<Box<i32>>>());
    println!("Option<u64>      {}", size_of::<Option<u64>>());
}
