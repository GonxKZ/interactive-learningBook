fn color(encendida: bool) -> &'static str {
    match encendida {
        true => "blanca",
        false => "negra",
    }
}

fn main() {
    let byte: u8 = std::env::args().count() as u8 + 1;
    let luz: bool = unsafe { std::mem::transmute(byte) };
    println!("{} {} {}", luz == true, luz == false, color(luz));
}
