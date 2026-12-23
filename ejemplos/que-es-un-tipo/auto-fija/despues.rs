fn main() {
    let mut pasos = Vec::new();
    pasos.push(7_u8);
    println!("{}", std::any::type_name_of_val(&pasos));
}
