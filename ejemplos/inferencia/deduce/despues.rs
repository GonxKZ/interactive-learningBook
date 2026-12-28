fn main() {
    let mut v = Vec::new();
    v.push(1u8);
    println!("{}", std::any::type_name_of_val(&v));
}
