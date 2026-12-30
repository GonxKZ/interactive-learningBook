pub trait Forma {
    fn area(&self) -> u64;
}

#[unsafe(no_mangle)]
pub fn area_de(forma: &dyn Forma) -> u64 {
    forma.area()
}
